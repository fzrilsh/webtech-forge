package evaluator

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"path"
	"strings"
	"time"

	"github.com/fzrilsh/webtech-forge/backend/internal/auth"
	"github.com/fzrilsh/webtech-forge/backend/internal/httputil"
	"github.com/fzrilsh/webtech-forge/backend/internal/models"
	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
)

const (
	StreamEvalLaravel = "stream:eval:laravel"
	StreamEvalReact   = "stream:eval:react"
	StreamEvalResults = "stream:eval:results"
	ResultsGroup      = "core-api-group"
)

type Orchestrator struct {
	db         *pgxpool.Pool
	rdb        *redis.Client
	sqlGrader  *SQLGrader
	httpGrader *HTTPGrader
	logger     *slog.Logger
}

func NewOrchestrator(db *pgxpool.Pool, rdb *redis.Client, sqlGrader *SQLGrader, httpGrader *HTTPGrader, logger *slog.Logger) *Orchestrator {
	return &Orchestrator{
		db:         db,
		rdb:        rdb,
		sqlGrader:  sqlGrader,
		httpGrader: httpGrader,
		logger:     logger,
	}
}

// StartResultConsumer listens for finished EvaluationResults from external worker
// containers (eval-laravel, eval-react) over Redis Streams and publishes updates.
func (o *Orchestrator) StartResultConsumer(ctx context.Context) {
	_ = o.rdb.XGroupCreateMkStream(ctx, StreamEvalResults, ResultsGroup, "0").Err()

	go func() {
		for {
			if ctx.Err() != nil {
				return
			}
			streams, err := o.rdb.XReadGroup(ctx, &redis.XReadGroupArgs{
				Group:    ResultsGroup,
				Consumer: "core-api-1",
				Streams:  []string{StreamEvalResults, ">"},
				Count:    10,
				Block:    2 * time.Second,
			}).Result()
			if err != nil {
				if !errors.Is(err, redis.Nil) && ctx.Err() == nil {
					time.Sleep(500 * time.Millisecond)
				}
				continue
			}

			for _, st := range streams {
				for _, msg := range st.Messages {
					rawPayload, _ := msg.Values["payload"].(string)
					if rawPayload != "" {
						var res models.EvaluationResult
						if err := json.Unmarshal([]byte(rawPayload), &res); err == nil {
							if err := o.persistResult(ctx, res); err != nil {
								o.logger.Error("persist async eval result failed", "submissionId", res.SubmissionID, "err", err)
							}
						}
					}
					_ = o.rdb.XAck(ctx, StreamEvalResults, ResultsGroup, msg.ID).Err()
				}
			}
		}
	}()
}

type evalRequest struct {
	Files map[string]string `json:"files"`
}

func (o *Orchestrator) HandleRun(w http.ResponseWriter, r *http.Request) {
	o.handleExecute(w, r, "run")
}

func (o *Orchestrator) HandleSubmit(w http.ResponseWriter, r *http.Request) {
	o.handleExecute(w, r, "submit")
}

func (o *Orchestrator) handleExecute(w http.ResponseWriter, r *http.Request, mode string) {
	user, _ := auth.UserFromContext(r.Context())
	challengeID := chi.URLParam(r, "id")

	var req evalRequest
	if err := httputil.DecodeJSON(r, &req); err != nil {
		httputil.Error(w, http.StatusBadRequest, "Format pengiriman kode tidak valid.")
		return
	}

	var (
		chlSlug, modSlug, courseSlug, evaluatorType string
		editableRaw, graderRaw                      []byte
		maxScore                                    int
	)
	err := o.db.QueryRow(r.Context(), `
		SELECT ch.slug, m.slug, c.slug, ch.evaluator_type, ch.editable_files, ch.grader_config, ch.max_score
		FROM challenges ch
		JOIN modules m ON m.id = ch.module_id
		JOIN courses c ON c.id = m.course_id
		WHERE ch.id = $1
	`, challengeID).Scan(&chlSlug, &modSlug, &courseSlug, &evaluatorType, &editableRaw, &graderRaw, &maxScore)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			httputil.Error(w, http.StatusNotFound, "Latihan tidak ditemukan.")
			return
		}
		httputil.Error(w, http.StatusInternalServerError, "Gagal memuat konfigurasi latihan.")
		return
	}

	var editableFiles []string
	var graderConfig map[string]any
	_ = json.Unmarshal(editableRaw, &editableFiles)
	_ = json.Unmarshal(graderRaw, &graderConfig)

	sanitizedFiles, err := FilterAllowedFiles(req.Files, editableFiles)
	if err != nil {
		httputil.Error(w, http.StatusBadRequest, err.Error())
		return
	}

	job := models.EvaluationJob{
		UserID:        user.ID,
		ChallengeID:   challengeID,
		CourseSlug:    courseSlug,
		ModuleSlug:    modSlug,
		ChallengeSlug: chlSlug,
		EvaluatorType: evaluatorType,
		Mode:          mode,
		Files:         sanitizedFiles,
		EditableFiles: editableFiles,
		GraderConfig:  graderConfig,
	}

	// Mode RUN does not write to submissions table
	if mode == "run" {
		if evaluatorType == "eval-mysql" {
			runCtx, cancel := context.WithTimeout(r.Context(), 8*time.Second)
			defer cancel()
			res := o.sqlGrader.Evaluate(runCtx, job)
			httputil.JSON(w, http.StatusOK, map[string]any{"result": res})
			return
		}
		httputil.Error(w, http.StatusBadRequest, "Mode coba jalankan langsung hanya tersedia pada editor SQL.")
		return
	}

	// Create submission row first
	submittedRaw, _ := json.Marshal(sanitizedFiles)
	var submissionID string
	err = o.db.QueryRow(r.Context(), `
		INSERT INTO submissions (user_id, challenge_id, evaluator_type, submitted_files, status, max_score)
		VALUES ($1, $2, $3, $4, 'queued', $5)
		RETURNING id
	`, user.ID, challengeID, evaluatorType, submittedRaw, maxScore).Scan(&submissionID)
	if err != nil {
		httputil.Error(w, http.StatusInternalServerError, "Gagal mencatat pengiriman jawaban.")
		return
	}
	job.SubmissionID = submissionID

	switch evaluatorType {
	case "eval-mysql":
		res := o.sqlGrader.Evaluate(r.Context(), job)
		res.SubmissionID = submissionID
		_ = o.persistResult(r.Context(), res)
		httputil.JSON(w, http.StatusOK, map[string]any{
			"submissionId": submissionID,
			"result":       res,
		})
		return

	case "eval-http-flow":
		res := o.httpGrader.Evaluate(r.Context(), job)
		res.SubmissionID = submissionID
		_ = o.persistResult(r.Context(), res)
		httputil.JSON(w, http.StatusOK, map[string]any{
			"submissionId": submissionID,
			"result":       res,
		})
		return

	case "eval-laravel-pest", "eval-react-vitest":
		streamName := StreamEvalLaravel
		if evaluatorType == "eval-react-vitest" {
			streamName = StreamEvalReact
		}
		payloadBytes, _ := json.Marshal(job)
		if err := o.rdb.XAdd(r.Context(), &redis.XAddArgs{
			Stream: streamName,
			Values: map[string]any{"payload": string(payloadBytes)},
		}).Err(); err != nil {
			httputil.Error(w, http.StatusServiceUnavailable, "Antrean evaluator sedang tidak tersedia. Coba beberapa saat lagi.")
			return
		}
		httputil.JSON(w, http.StatusAccepted, map[string]any{
			"submissionId": submissionID,
			"status":       "queued",
		})
		return

	default:
		httputil.Error(w, http.StatusBadRequest, "Tipe evaluator tidak dikenali.")
	}
}

func (o *Orchestrator) HandleGetSubmission(w http.ResponseWriter, r *http.Request) {
	user, _ := auth.UserFromContext(r.Context())
	subID := chi.URLParam(r, "id")

	sub, err := o.fetchSubmissionForUser(r.Context(), subID, user)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			httputil.Error(w, http.StatusNotFound, "Riwayat penilaian tidak ditemukan.")
			return
		}
		httputil.Error(w, http.StatusInternalServerError, "Gagal memuat hasil penilaian.")
		return
	}
	httputil.JSON(w, http.StatusOK, map[string]any{"submission": sub})
}

func (o *Orchestrator) HandleStreamSubmission(w http.ResponseWriter, r *http.Request) {
	user, _ := auth.UserFromContext(r.Context())
	subID := chi.URLParam(r, "id")

	sub, err := o.fetchSubmissionForUser(r.Context(), subID, user)
	if err != nil {
		httputil.Error(w, http.StatusNotFound, "Penilaian tidak ditemukan.")
		return
	}

	flusher, ok := w.(http.Flusher)
	if !ok {
		httputil.Error(w, http.StatusInternalServerError, "Streaming tidak didukung.")
		return
	}

	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache, no-transform")
	w.Header().Set("Connection", "keep-alive")
	w.Header().Set("X-Accel-Buffering", "no")

	sendEvent := func(data any) {
		b, _ := json.Marshal(data)
		_, _ = fmt.Fprintf(w, "event: update\ndata: %s\n\n", string(b))
		flusher.Flush()
	}

	// Send current state immediately (eliminates race condition if worker finished fast)
	sendEvent(sub)
	if isTerminalStatus(sub.Status) {
		return
	}

	pubsub := o.rdb.Subscribe(r.Context(), "submission:"+subID)
	defer pubsub.Close()

	ch := pubsub.Channel()
	heartbeat := time.NewTicker(15 * time.Second)
	defer heartbeat.Stop()

	timeout := time.NewTimer(60 * time.Second)
	defer timeout.Stop()

	for {
		select {
		case <-r.Context().Done():
			return
		case <-timeout.C:
			return
		case <-heartbeat.C:
			_, _ = fmt.Fprint(w, ": ping\n\n")
			flusher.Flush()
		case _, ok := <-ch:
			if !ok {
				return
			}
			latest, err := o.fetchSubmissionForUser(r.Context(), subID, user)
			if err == nil {
				sendEvent(latest)
				if isTerminalStatus(latest.Status) {
					return
				}
			}
		}
	}
}

func (o *Orchestrator) HandleListChallengeSubmissions(w http.ResponseWriter, r *http.Request) {
	user, _ := auth.UserFromContext(r.Context())
	challengeID := chi.URLParam(r, "id")

	rows, err := o.db.Query(r.Context(), `
		SELECT id, status, score, max_score, rubric_results, execution_time_ms, created_at
		FROM submissions
		WHERE user_id = $1 AND challenge_id = $2
		ORDER BY created_at DESC
		LIMIT 20
	`, user.ID, challengeID)
	if err != nil {
		httputil.Error(w, http.StatusInternalServerError, "Gagal memuat riwayat percobaan.")
		return
	}
	defer rows.Close()

	items := make([]map[string]any, 0)
	for rows.Next() {
		var id, status string
		var score, maxScore, execMs int
		var rubricRaw []byte
		var createdAt time.Time
		if rows.Scan(&id, &status, &score, &maxScore, &rubricRaw, &execMs, &createdAt) == nil {
			var rubric []models.RubricResult
			_ = json.Unmarshal(rubricRaw, &rubric)
			items = append(items, map[string]any{
				"id":              id,
				"status":          status,
				"score":           score,
				"maxScore":        maxScore,
				"rubricResults":   rubric,
				"executionTimeMs": execMs,
				"createdAt":       createdAt,
			})
		}
	}

	httputil.JSON(w, http.StatusOK, map[string]any{"submissions": items})
}

func (o *Orchestrator) persistResult(ctx context.Context, res models.EvaluationResult) error {
	rubricRaw, _ := json.Marshal(res.RubricResults)
	runtimeRaw, _ := json.Marshal(res.RuntimeOutput)

	_, err := o.db.Exec(ctx, `
		UPDATE submissions
		SET status = $2, score = $3, max_score = $4, rubric_results = $5, runtime_output = $6, execution_time_ms = $7
		WHERE id = $1
	`, res.SubmissionID, res.Status, res.Score, res.MaxScore, rubricRaw, runtimeRaw, res.ExecutionTimeMs)
	if err != nil {
		return err
	}
	_ = o.rdb.Publish(ctx, "submission:"+res.SubmissionID, res.Status).Err()
	return nil
}

func (o *Orchestrator) fetchSubmissionForUser(ctx context.Context, subID string, user *models.User) (*models.Submission, error) {
	var sub models.Submission
	var filesRaw, rubricRaw, runtimeRaw []byte
	var err error
	if user.Role == "mentor" || user.Role == "admin" {
		err = o.db.QueryRow(ctx, `
			SELECT id, user_id, challenge_id, evaluator_type, submitted_files, status, score, max_score, rubric_results, runtime_output, execution_time_ms, created_at
			FROM submissions WHERE id = $1
		`, subID).Scan(&sub.ID, &sub.UserID, &sub.ChallengeID, &sub.EvaluatorType, &filesRaw, &sub.Status, &sub.Score, &sub.MaxScore, &rubricRaw, &runtimeRaw, &sub.ExecutionTimeMs, &sub.CreatedAt)
	} else {
		err = o.db.QueryRow(ctx, `
			SELECT id, user_id, challenge_id, evaluator_type, submitted_files, status, score, max_score, rubric_results, runtime_output, execution_time_ms, created_at
			FROM submissions WHERE id = $1 AND user_id = $2
		`, subID, user.ID).Scan(&sub.ID, &sub.UserID, &sub.ChallengeID, &sub.EvaluatorType, &filesRaw, &sub.Status, &sub.Score, &sub.MaxScore, &rubricRaw, &runtimeRaw, &sub.ExecutionTimeMs, &sub.CreatedAt)
	}
	if err != nil {
		return nil, err
	}
	_ = json.Unmarshal(filesRaw, &sub.SubmittedFiles)
	_ = json.Unmarshal(rubricRaw, &sub.RubricResults)
	_ = json.Unmarshal(runtimeRaw, &sub.RuntimeOutput)
	return &sub, nil
}

// FilterAllowedFiles prevents path traversal and restricts edits to editable_files.
func FilterAllowedFiles(input map[string]string, allowed []string) (map[string]string, error) {
	if len(allowed) == 0 {
		return map[string]string{}, nil
	}
	allowSet := make(map[string]bool, len(allowed))
	for _, f := range allowed {
		clean := path.Clean(strings.TrimPrefix(f, "/"))
		allowSet[clean] = true
	}

	out := make(map[string]string, len(allowed))
	for rawKey, val := range input {
		if strings.Contains(rawKey, "..") || strings.HasPrefix(rawKey, "/") || strings.ContainsRune(rawKey, '\\') {
			return nil, fmt.Errorf("nama berkas tidak diizinkan: %s", rawKey)
		}
		clean := path.Clean(rawKey)
		if !allowSet[clean] {
			return nil, fmt.Errorf("berkas %s tidak termasuk daftar berkas yang boleh diubah", rawKey)
		}
		if len(val) > 256*1024 {
			return nil, fmt.Errorf("ukuran berkas %s melebihi batas 256 KB", rawKey)
		}
		out[clean] = val
	}
	return out, nil
}

func isTerminalStatus(st string) bool {
	return st == "passed" || st == "partial" || st == "failed" || st == "error" || st == "timeout"
}
