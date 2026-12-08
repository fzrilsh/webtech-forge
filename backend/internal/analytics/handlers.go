package analytics

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"sort"
	"strings"
	"time"

	"github.com/fzrilsh/webtech-forge/backend/internal/auth"
	"github.com/fzrilsh/webtech-forge/backend/internal/httputil"
	"github.com/fzrilsh/webtech-forge/backend/internal/models"
	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type SandboxDestroyer interface {
	Destroy(ctx context.Context, userID string) error
}

type Handler struct {
	db               *pgxpool.Pool
	sandboxDestroyer SandboxDestroyer
}

func NewHandler(db *pgxpool.Pool, sandboxDestroyer SandboxDestroyer) *Handler {
	return &Handler{db: db, sandboxDestroyer: sandboxDestroyer}
}

func (h *Handler) HandleMyAnalytics(w http.ResponseWriter, r *http.Request) {
	user, _ := auth.UserFromContext(r.Context())
	result, err := h.computeUserAnalytics(r.Context(), user.ID)
	if err != nil {
		httputil.Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	httputil.JSON(w, http.StatusOK, result)
}

func (h *Handler) computeUserAnalytics(ctx context.Context, userID string) (map[string]any, error) {
	// 1. Challenge progress & module breakdown
	rows, err := h.db.Query(ctx, `
		SELECT
			m.id, m.title, m.order_index,
			ch.id, ch.title, ch.max_score, ch.topic_tags,
			COALESCE(MAX(s.score), 0) AS best_score,
			COUNT(s.id) AS attempts
		FROM challenges ch
		JOIN modules m ON m.id = ch.module_id
		JOIN courses c ON c.id = m.course_id
		LEFT JOIN submissions s ON s.challenge_id = ch.id AND s.user_id = $1
		WHERE c.is_published = TRUE
		GROUP BY m.id, m.title, m.order_index, ch.id, ch.title, ch.max_score, ch.topic_tags, ch.order_index
		ORDER BY m.order_index ASC, ch.order_index ASC
	`, userID)
	if err != nil {
		return nil, errors.New("Gagal menghitung analitik belajar.")
	}
	defer rows.Close()

	type moduleProgress struct {
		ModuleID   string `json:"moduleId"`
		Title      string `json:"title"`
		Total      int    `json:"total"`
		Completed  int    `json:"completed"`
		AvgScore   int    `json:"avgScore"`
		scoreSum   int
		attempted  int
	}
	type topicStat struct {
		Topic     string `json:"topic"`
		Total     int    `json:"total"`
		Mastered  int    `json:"mastered"`
		AvgScore  int    `json:"avgScore"`
		scoreSum  int
	}

	modMap := map[string]*moduleProgress{}
	modOrder := []string{}
	topicMap := map[string]*topicStat{}

	totalChallenges := 0
	completedChallenges := 0
	attemptedChallenges := 0
	bestScoreSum := 0
	totalAttempts := 0

	challengeTitles := map[string]string{}

	for rows.Next() {
		var modID, modTitle, chlID, chlTitle string
		var modOrderIdx, maxScore, bestScore, attempts int
		var tagsRaw []byte
		if err := rows.Scan(&modID, &modTitle, &modOrderIdx, &chlID, &chlTitle, &maxScore, &tagsRaw, &bestScore, &attempts); err != nil {
			continue
		}
		challengeTitles[chlID] = chlTitle
		totalChallenges++
		totalAttempts += attempts
		if attempts > 0 {
			attemptedChallenges++
			bestScoreSum += bestScore
		}
		if bestScore >= maxScore && maxScore > 0 {
			completedChallenges++
		}

		mp, ok := modMap[modID]
		if !ok {
			mp = &moduleProgress{ModuleID: modID, Title: modTitle}
			modMap[modID] = mp
			modOrder = append(modOrder, modID)
		}
		mp.Total++
		if bestScore >= maxScore && maxScore > 0 {
			mp.Completed++
		}
		if attempts > 0 {
			mp.attempted++
			mp.scoreSum += bestScore
		}

		var tags []string
		_ = json.Unmarshal(tagsRaw, &tags)
		for _, tag := range tags {
			ts, exists := topicMap[tag]
			if !exists {
				ts = &topicStat{Topic: tag}
				topicMap[tag] = ts
			}
			ts.Total++
			ts.scoreSum += bestScore
			if bestScore >= maxScore && maxScore > 0 {
				ts.Mastered++
			}
		}
	}

	modules := make([]moduleProgress, 0, len(modOrder))
	for _, id := range modOrder {
		mp := modMap[id]
		if mp.attempted > 0 {
			mp.AvgScore = mp.scoreSum / mp.attempted
		}
		modules = append(modules, *mp)
	}

	topics := make([]topicStat, 0, len(topicMap))
	for _, ts := range topicMap {
		if ts.Total > 0 {
			ts.AvgScore = ts.scoreSum / ts.Total
		}
		topics = append(topics, *ts)
	}
	sort.Slice(topics, func(i, j int) bool {
		return topics[i].AvgScore < topics[j].AvgScore
	})

	// 2. Weak criteria & recent attempts from user's submissions
	subRows, err := h.db.Query(ctx, `
		SELECT s.id, s.challenge_id, ch.title, s.status, s.score, s.max_score, s.rubric_results, s.created_at
		FROM submissions s
		JOIN challenges ch ON ch.id = s.challenge_id
		WHERE s.user_id = $1
		ORDER BY s.created_at DESC
		LIMIT 40
	`, userID)
	if err != nil {
		return nil, errors.New("Gagal memuat riwayat percobaan.")
	}
	defer subRows.Close()

	type weakPattern struct {
		CriteriaID     string `json:"criteriaId"`
		Title          string `json:"title"`
		TopicTag       string `json:"topicTag,omitempty"`
		ChallengeID    string `json:"challengeId"`
		ChallengeTitle string `json:"challengeTitle"`
		FailCount      int    `json:"failCount"`
		LastFeedback   string `json:"lastFeedback"`
	}
	type recentAttempt struct {
		ID             string    `json:"id"`
		ChallengeID    string    `json:"challengeId"`
		ChallengeTitle string    `json:"challengeTitle"`
		Status         string    `json:"status"`
		Score          int       `json:"score"`
		MaxScore       int       `json:"maxScore"`
		CreatedAt      time.Time `json:"createdAt"`
	}

	weakMap := map[string]*weakPattern{}
	recent := make([]recentAttempt, 0, 15)
	timeline := make([]recentAttempt, 0, 20)
	studyDays := map[string]bool{}

	for subRows.Next() {
		var id, chlID, chlTitle, status string
		var score, maxScore int
		var rubricRaw []byte
		var createdAt time.Time
		if subRows.Scan(&id, &chlID, &chlTitle, &status, &score, &maxScore, &rubricRaw, &createdAt) != nil {
			continue
		}
		studyDays[createdAt.Format("2006-01-02")] = true

		att := recentAttempt{
			ID:             id,
			ChallengeID:    chlID,
			ChallengeTitle: chlTitle,
			Status:         status,
			Score:          score,
			MaxScore:       maxScore,
			CreatedAt:      createdAt,
		}
		if len(recent) < 12 {
			recent = append(recent, att)
		}
		if len(timeline) < 20 {
			timeline = append(timeline, att)
		}

		var rubric []models.RubricResult
		_ = json.Unmarshal(rubricRaw, &rubric)
		for _, rItem := range rubric {
			if rItem.Passed {
				continue
			}
			key := chlID + ":" + rItem.CriteriaID
			wp, ok := weakMap[key]
			if !ok {
				wp = &weakPattern{
					CriteriaID:     rItem.CriteriaID,
					Title:          rItem.Title,
					TopicTag:       rItem.TopicTag,
					ChallengeID:    chlID,
					ChallengeTitle: chlTitle,
					LastFeedback:   rItem.Feedback,
				}
				weakMap[key] = wp
			}
			wp.FailCount++
		}
	}

	// Reverse timeline to chronological ascending
	for i, j := 0, len(timeline)-1; i < j; i, j = i+1, j-1 {
		timeline[i], timeline[j] = timeline[j], timeline[i]
	}

	weakList := make([]weakPattern, 0, len(weakMap))
	for _, wp := range weakMap {
		weakList = append(weakList, *wp)
	}
	sort.Slice(weakList, func(i, j int) bool {
		return weakList[i].FailCount > weakList[j].FailCount
	})
	if len(weakList) > 6 {
		weakList = weakList[:6]
	}

	avgBest := 0
	if attemptedChallenges > 0 {
		avgBest = bestScoreSum / attemptedChallenges
	}

	return map[string]any{
		"summary": map[string]any{
			"totalChallenges":     totalChallenges,
			"completedChallenges": completedChallenges,
			"attemptedChallenges": attemptedChallenges,
			"averageBestScore":    avgBest,
			"totalAttempts":       totalAttempts,
			"activeDays":          len(studyDays),
		},
		"modules":        modules,
		"topics":         topics,
		"weakPatterns":   weakList,
		"scoreTimeline":  timeline,
		"recentAttempts": recent,
	}, nil
}

func (h *Handler) HandleMentorAnalytics(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	rows, err := h.db.Query(ctx, `
		WITH best_per_challenge AS (
			SELECT s.user_id, s.challenge_id, MAX(s.score) AS best_score, COUNT(*) AS attempts
			FROM submissions s
			GROUP BY s.user_id, s.challenge_id
		),
		total_chl AS (
			SELECT COUNT(*) AS cnt FROM challenges
		)
		SELECT
			u.id, u.name, u.email, u.is_active, u.created_at,
			COALESCE(ic.code, '') AS invite_code,
			COALESCE(ic.label, '') AS invite_label,
			COUNT(b.challenge_id) FILTER (WHERE b.best_score >= ch.max_score) AS completed,
			COALESCE(ROUND(AVG(b.best_score)), 0)::int AS avg_score,
			COALESCE(SUM(b.attempts), 0)::int AS total_attempts,
			(SELECT cnt FROM total_chl) AS total_challenges
		FROM users u
		LEFT JOIN invite_codes ic ON ic.id = u.invite_code_id
		LEFT JOIN best_per_challenge b ON b.user_id = u.id
		LEFT JOIN challenges ch ON ch.id = b.challenge_id
		WHERE u.role = 'student'
		GROUP BY u.id, ic.code, ic.label
		ORDER BY u.is_active DESC, completed DESC, avg_score DESC, u.name ASC
	`)
	if err != nil {
		httputil.Error(w, http.StatusInternalServerError, "Gagal memuat rekap progres siswa.")
		return
	}
	defer rows.Close()

	students := make([]map[string]any, 0)
	for rows.Next() {
		var id, name, email, inviteCode, inviteLabel string
		var isActive bool
		var createdAt time.Time
		var completed, avgScore, totalAttempts, totalChallenges int
		if rows.Scan(&id, &name, &email, &isActive, &createdAt, &inviteCode, &inviteLabel, &completed, &avgScore, &totalAttempts, &totalChallenges) == nil {
			students = append(students, map[string]any{
				"id":              id,
				"name":            name,
				"email":           email,
				"isActive":        isActive,
				"inviteCode":      inviteCode,
				"inviteLabel":     inviteLabel,
				"completed":       completed,
				"totalChallenges": totalChallenges,
				"avgScore":        avgScore,
				"totalAttempts":   totalAttempts,
				"joinedAt":        createdAt,
			})
		}
	}

	httputil.JSON(w, http.StatusOK, map[string]any{
		"students": students,
	})
}

func (h *Handler) HandleGetStudentDetail(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	ctx := r.Context()

	var studentID, name, email, role string
	var isActive bool
	var createdAt, updatedAt time.Time
	var inviteID, inviteCode, inviteLabel *string
	var inviteActive *bool
	var activeSessions int
	var lastSubmissionAt *time.Time

	err := h.db.QueryRow(ctx, `
		SELECT
			u.id, u.name, u.email, u.role, u.is_active, u.created_at, u.updated_at,
			ic.id, ic.code, ic.label, ic.is_active,
			(SELECT COUNT(*) FROM sessions s WHERE s.user_id = u.id AND s.expires_at > NOW())::int AS active_sessions,
			(SELECT MAX(sub.created_at) FROM submissions sub WHERE sub.user_id = u.id) AS last_submission_at
		FROM users u
		LEFT JOIN invite_codes ic ON ic.id = u.invite_code_id
		WHERE u.id::text = $1 AND u.role = 'student'
	`, id).Scan(
		&studentID, &name, &email, &role, &isActive, &createdAt, &updatedAt,
		&inviteID, &inviteCode, &inviteLabel, &inviteActive,
		&activeSessions, &lastSubmissionAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			httputil.Error(w, http.StatusNotFound, "Akun peserta didik tidak ditemukan.")
			return
		}
		httputil.Error(w, http.StatusInternalServerError, "Gagal memuat detail akun peserta didik.")
		return
	}

	var invitePayload any
	if inviteID != nil && inviteCode != nil {
		labelVal := ""
		if inviteLabel != nil {
			labelVal = *inviteLabel
		}
		activeVal := false
		if inviteActive != nil {
			activeVal = *inviteActive
		}
		invitePayload = map[string]any{
			"id":       *inviteID,
			"code":     *inviteCode,
			"label":    labelVal,
			"isActive": activeVal,
		}
	}

	var sandboxPayload any
	var dbName, dbUser string
	var sizeBytes int64
	var sbCreatedAt, sbLastAccessed time.Time
	sbErr := h.db.QueryRow(ctx, `
		SELECT resource_identifier, db_username, size_bytes, created_at, last_accessed_at
		FROM user_sandboxes
		WHERE user_id = $1 AND provider_type = 'mysql_phpmyadmin' AND status = 'active'
		LIMIT 1
	`, studentID).Scan(&dbName, &dbUser, &sizeBytes, &sbCreatedAt, &sbLastAccessed)
	if sbErr == nil {
		sandboxPayload = map[string]any{
			"databaseName":   dbName,
			"dbUsername":     dbUser,
			"sizeBytes":      sizeBytes,
			"createdAt":      sbCreatedAt,
			"lastAccessedAt": sbLastAccessed,
		}
	}

	analyticsData, err := h.computeUserAnalytics(ctx, studentID)
	if err != nil {
		httputil.Error(w, http.StatusInternalServerError, err.Error())
		return
	}

	httputil.JSON(w, http.StatusOK, map[string]any{
		"student": map[string]any{
			"id":               studentID,
			"name":             name,
			"email":            email,
			"role":             role,
			"isActive":         isActive,
			"createdAt":        createdAt,
			"updatedAt":        updatedAt,
			"activeSessions":   activeSessions,
			"lastSubmissionAt": lastSubmissionAt,
			"inviteCode":       invitePayload,
		},
		"sandbox":   sandboxPayload,
		"analytics": analyticsData,
	})
}

func (h *Handler) HandleListInviteCodes(w http.ResponseWriter, r *http.Request) {
	rows, err := h.db.Query(r.Context(), `
		SELECT id, code, label, max_uses, used_count, is_active, expires_at, created_at
		FROM invite_codes
		ORDER BY created_at DESC
	`)
	if err != nil {
		httputil.Error(w, http.StatusInternalServerError, "Gagal memuat daftar kode undangan.")
		return
	}
	defer rows.Close()

	codes := make([]map[string]any, 0)
	for rows.Next() {
		var id, code, label string
		var maxUses, usedCount int
		var isActive bool
		var expiresAt *time.Time
		var createdAt time.Time
		if rows.Scan(&id, &code, &label, &maxUses, &usedCount, &isActive, &expiresAt, &createdAt) == nil {
			codes = append(codes, map[string]any{
				"id":        id,
				"code":      code,
				"label":     label,
				"maxUses":   maxUses,
				"usedCount": usedCount,
				"isActive":  isActive,
				"expiresAt": expiresAt,
				"createdAt": createdAt,
			})
		}
	}
	httputil.JSON(w, http.StatusOK, map[string]any{"inviteCodes": codes})
}

type createInviteReq struct {
	Code    string `json:"code"`
	Label   string `json:"label"`
	MaxUses int    `json:"maxUses"`
}

func (h *Handler) HandleCreateInviteCode(w http.ResponseWriter, r *http.Request) {
	user, _ := auth.UserFromContext(r.Context())
	var req createInviteReq
	if err := httputil.DecodeJSON(r, &req); err != nil {
		httputil.Error(w, http.StatusBadRequest, "Format data kode undangan tidak valid.")
		return
	}
	req.Code = strings.TrimSpace(strings.ToUpper(req.Code))
	req.Label = strings.TrimSpace(req.Label)
	if len(req.Code) < 4 {
		httputil.ValidationError(w, "Kode undangan minimal 4 karakter.", map[string]string{
			"code": "Minimal 4 huruf atau angka.",
		})
		return
	}
	if req.MaxUses < 0 {
		req.MaxUses = 0
	}

	var id string
	err := h.db.QueryRow(r.Context(), `
		INSERT INTO invite_codes (code, label, max_uses, created_by)
		VALUES ($1, $2, $3, $4)
		RETURNING id
	`, req.Code, req.Label, req.MaxUses, user.ID).Scan(&id)
	if err != nil {
		httputil.Error(w, http.StatusConflict, "Kode undangan tersebut sudah ada.")
		return
	}

	httputil.JSON(w, http.StatusCreated, map[string]any{
		"id":   id,
		"code": req.Code,
	})
}

type toggleInviteReq struct {
	IsActive bool `json:"isActive"`
}

func (h *Handler) HandleToggleInviteCode(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var req toggleInviteReq
	if err := httputil.DecodeJSON(r, &req); err != nil {
		httputil.Error(w, http.StatusBadRequest, "Format request tidak valid.")
		return
	}
	_, err := h.db.Exec(r.Context(), `UPDATE invite_codes SET is_active = $2 WHERE id = $1`, id, req.IsActive)
	if err != nil {
		httputil.Error(w, http.StatusInternalServerError, "Gagal memperbarui status kode undangan.")
		return
	}
	httputil.JSON(w, http.StatusOK, map[string]any{"updated": true})
}

type toggleStudentReq struct {
	IsActive bool `json:"isActive"`
}

func (h *Handler) HandleToggleStudentStatus(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	var req toggleStudentReq
	if err := httputil.DecodeJSON(r, &req); err != nil {
		httputil.Error(w, http.StatusBadRequest, "Format request tidak valid.")
		return
	}

	ctx := r.Context()
	tag, err := h.db.Exec(ctx, `
		UPDATE users
		SET is_active = $2, updated_at = NOW()
		WHERE id = $1 AND role = 'student'
	`, id, req.IsActive)
	if err != nil {
		httputil.Error(w, http.StatusInternalServerError, "Gagal memperbarui status akun siswa.")
		return
	}
	if tag.RowsAffected() == 0 {
		httputil.Error(w, http.StatusNotFound, "Akun siswa tidak ditemukan.")
		return
	}

	if !req.IsActive {
		_, _ = h.db.Exec(ctx, `DELETE FROM sessions WHERE user_id = $1`, id)
	}

	httputil.JSON(w, http.StatusOK, map[string]any{
		"updated":  true,
		"isActive": req.IsActive,
	})
}

func (h *Handler) HandleDeleteStudent(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	ctx := r.Context()

	var isActive bool
	err := h.db.QueryRow(ctx, `
		SELECT is_active
		FROM users
		WHERE id = $1 AND role = 'student'
	`, id).Scan(&isActive)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			httputil.Error(w, http.StatusNotFound, "Akun siswa tidak ditemukan.")
			return
		}
		httputil.Error(w, http.StatusInternalServerError, "Gagal memeriksa status akun siswa.")
		return
	}

	if isActive {
		httputil.Error(w, http.StatusConflict, "Nonaktifkan akun terlebih dahulu sebelum menghapus.")
		return
	}

	if h.sandboxDestroyer != nil {
		_ = h.sandboxDestroyer.Destroy(ctx, id)
	}

	tag, err := h.db.Exec(ctx, `
		DELETE FROM users
		WHERE id = $1 AND role = 'student' AND is_active = FALSE
	`, id)
	if err != nil {
		httputil.Error(w, http.StatusInternalServerError, "Gagal menghapus akun siswa.")
		return
	}
	if tag.RowsAffected() == 0 {
		httputil.Error(w, http.StatusConflict, "Akun harus dalam status nonaktif untuk dihapus.")
		return
	}

	httputil.JSON(w, http.StatusOK, map[string]any{"deleted": true})
}
