package evaluator

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/fzrilsh/webtech-forge/backend/internal/auth"
	"github.com/fzrilsh/webtech-forge/backend/internal/httputil"
	"github.com/fzrilsh/webtech-forge/backend/internal/models"
	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
)

type HTTPGrader struct {
	db         *pgxpool.Pool
	rdb        *redis.Client
	contentDir string
}

func NewHTTPGrader(db *pgxpool.Pool, rdb *redis.Client, contentDir string) *HTTPGrader {
	return &HTTPGrader{db: db, rdb: rdb, contentDir: contentDir}
}

type mockState struct {
	ResourceName   string                   `json:"resourceName"`
	RequireAuth    bool                     `json:"requireAuth"`
	ProtectedPaths []string                 `json:"protectedPaths"`
	AdminOnlyPaths []string                 `json:"adminOnlyPaths"`
	RequiredFields []string                 `json:"requiredFields"`
	Users          []map[string]string      `json:"users"`
	Tokens         map[string]string        `json:"tokens"` // token -> email
	NextID         int                      `json:"nextId"`
	Items          []map[string]any         `json:"items"`
}

type httpTraceEntry struct {
	Method        string            `json:"method"`
	Path          string            `json:"path"`
	Status        int               `json:"status"`
	UsedAuthToken bool              `json:"usedAuthToken"`
	Query         map[string]string `json:"query,omitempty"`
	Timestamp     time.Time         `json:"timestamp"`
}

type httpSpec struct {
	MaxScore int             `json:"maxScore"`
	Criteria []httpCriterion `json:"criteria"`
}

type httpCriterion struct {
	ID                 string `json:"id"`
	Title              string `json:"title"`
	TopicTag           string `json:"topicTag"`
	Weight             int    `json:"weight"`
	Method             string `json:"method"`
	PathPrefix         string `json:"pathPrefix"`
	ExactPath          string `json:"exactPath"`
	RequiredQueryKey   string `json:"requiredQueryKey"`
	RequiredQueryValue string `json:"requiredQueryValue"`
	ExpectedStatus     int    `json:"expectedStatus"`
	RequireAuth        bool   `json:"requireAuth"`
	PassFeedback       string `json:"passFeedback"`
	FailFeedback       string `json:"failFeedback"`
}

func (g *HTTPGrader) HandleMockProxy(w http.ResponseWriter, r *http.Request) {
	user, _ := auth.UserFromContext(r.Context())
	challengeID := chi.URLParam(r, "challengeId")
	subPath := "/" + strings.TrimPrefix(chi.URLParam(r, "*"), "/")

	graderDir, err := g.lookupGraderDir(r.Context(), challengeID)
	if err != nil {
		httputil.Error(w, http.StatusNotFound, "Latihan HTTP tidak ditemukan.")
		return
	}

	state, err := g.loadOrInitState(r.Context(), user.ID, challengeID, graderDir)
	if err != nil {
		httputil.Error(w, http.StatusInternalServerError, "Gagal memuat kondisi server simulasi.")
		return
	}

	rawBody, _ := io.ReadAll(io.LimitReader(r.Body, 1<<20))
	var bodyMap map[string]any
	if len(strings.TrimSpace(string(rawBody))) > 0 {
		if err := json.Unmarshal(rawBody, &bodyMap); err != nil {
			g.respondAndRecord(r.Context(), w, user.ID, challengeID, r.Method, subPath, false, r.URL.Query(), http.StatusBadRequest, map[string]any{
				"status":  "error",
				"message": "Format JSON pada body request tidak valid.",
			})
			return
		}
	}

	authHeader := strings.TrimSpace(r.Header.Get("Authorization"))
	token := ""
	if strings.HasPrefix(strings.ToLower(authHeader), "bearer ") {
		token = strings.TrimSpace(authHeader[7:])
	}
	authedEmail, hasValidToken := state.Tokens[token]

	// Handle /auth/login
	if r.Method == http.MethodPost && subPath == "/auth/login" {
		email := strings.TrimSpace(fmt.Sprintf("%v", bodyMap["email"]))
		password := strings.TrimSpace(fmt.Sprintf("%v", bodyMap["password"]))
		if email == "" || email == "<nil>" || password == "" || password == "<nil>" {
			g.respondAndRecord(r.Context(), w, user.ID, challengeID, r.Method, subPath, false, r.URL.Query(), http.StatusUnprocessableEntity, map[string]any{
				"status":  "error",
				"message": "Email dan password wajib diisi.",
				"errors": map[string][]string{
					"email": {"Kolom email dan password tidak boleh kosong."},
				},
			})
			return
		}
		var matched map[string]string
		for _, u := range state.Users {
			if strings.EqualFold(u["email"], email) && u["password"] == password {
				matched = u
				break
			}
		}
		if matched == nil {
			g.respondAndRecord(r.Context(), w, user.ID, challengeID, r.Method, subPath, false, r.URL.Query(), http.StatusUnauthorized, map[string]any{
				"status":  "error",
				"message": "Email atau kata sandi salah.",
			})
			return
		}

		buf := make([]byte, 16)
		_, _ = rand.Read(buf)
		newToken := "tok_" + hex.EncodeToString(buf)
		if state.Tokens == nil {
			state.Tokens = map[string]string{}
		}
		state.Tokens[newToken] = matched["email"]
		_ = g.saveState(r.Context(), user.ID, challengeID, state)

		g.respondAndRecord(r.Context(), w, user.ID, challengeID, r.Method, subPath, false, r.URL.Query(), http.StatusOK, map[string]any{
			"status":  "success",
			"message": "Login berhasil.",
			"data": map[string]any{
				"token": newToken,
				"user": map[string]string{
					"name":  matched["name"],
					"email": matched["email"],
				},
			},
		})
		return
	}

	// Check protected & admin-only paths
	if (state.isProtected(subPath) || state.isAdminOnly(subPath)) && !hasValidToken {
		g.respondAndRecord(r.Context(), w, user.ID, challengeID, r.Method, subPath, false, r.URL.Query(), http.StatusUnauthorized, map[string]any{
			"status":  "error",
			"message": "Token Bearer tidak ada atau tidak valid. Kirim header Authorization: Bearer <token>.",
		})
		return
	}

	if state.isAdminOnly(subPath) {
		role := state.userRole(authedEmail)
		if role != "admin" {
			g.respondAndRecord(r.Context(), w, user.ID, challengeID, r.Method, subPath, hasValidToken, r.URL.Query(), http.StatusForbidden, map[string]any{
				"status":  "error",
				"message": "Akses ditolak: hanya admin yang diizinkan membuka endpoint ini.",
			})
			return
		}
		g.respondAndRecord(r.Context(), w, user.ID, challengeID, r.Method, subPath, hasValidToken, r.URL.Query(), http.StatusOK, map[string]any{
			"status": "success",
			"data":   map[string]any{"report": "Ringkasan laporan admin"},
		})
		return
	}

	if r.Method == http.MethodGet && subPath == "/auth/me" {
		g.respondAndRecord(r.Context(), w, user.ID, challengeID, r.Method, subPath, hasValidToken, r.URL.Query(), http.StatusOK, map[string]any{
			"status": "success",
			"data": map[string]any{
				"email": authedEmail,
			},
		})
		return
	}

	// Resource CRUD routes (/items or /books or configured ResourceName)
	resPath := "/" + strings.TrimPrefix(state.ResourceName, "/")
	if subPath == resPath {
		switch r.Method {
		case http.MethodGet:
			filtered := filterItems(state.Items, r.URL.Query())
			g.respondAndRecord(r.Context(), w, user.ID, challengeID, r.Method, subPath, hasValidToken, r.URL.Query(), http.StatusOK, map[string]any{
				"status": "success",
				"data":   filtered,
			})
			return
		case http.MethodPost:
			missing := map[string][]string{}
			for _, f := range state.RequiredFields {
				val, ok := bodyMap[f]
				if !ok || strings.TrimSpace(fmt.Sprintf("%v", val)) == "" || val == nil {
					missing[f] = []string{fmt.Sprintf("Kolom %s wajib diisi.", f)}
				}
			}
			if len(missing) > 0 {
				g.respondAndRecord(r.Context(), w, user.ID, challengeID, r.Method, subPath, hasValidToken, r.URL.Query(), http.StatusUnprocessableEntity, map[string]any{
					"status":  "error",
					"message": "Data permintaan belum valid.",
					"errors":  missing,
				})
				return
			}
			newItem := map[string]any{}
			for k, v := range bodyMap {
				newItem[k] = v
			}
			newItem["id"] = state.NextID
			state.NextID++
			state.Items = append(state.Items, newItem)
			_ = g.saveState(r.Context(), user.ID, challengeID, state)

			g.respondAndRecord(r.Context(), w, user.ID, challengeID, r.Method, subPath, hasValidToken, r.URL.Query(), http.StatusCreated, map[string]any{
				"status":  "success",
				"message": "Data berhasil ditambahkan.",
				"data":    newItem,
			})
			return
		}
	}

	if strings.HasPrefix(subPath, resPath+"/") {
		idStr := strings.TrimPrefix(subPath, resPath+"/")
		idVal, err := strconv.Atoi(idStr)
		if err != nil {
			g.respondAndRecord(r.Context(), w, user.ID, challengeID, r.Method, subPath, hasValidToken, r.URL.Query(), http.StatusNotFound, map[string]any{
				"status":  "error",
				"message": "Data tidak ditemukan.",
			})
			return
		}

		idx := -1
		for i, it := range state.Items {
			if int(toFloat(it["id"])) == idVal {
				idx = i
				break
			}
		}
		if idx == -1 {
			g.respondAndRecord(r.Context(), w, user.ID, challengeID, r.Method, subPath, hasValidToken, r.URL.Query(), http.StatusNotFound, map[string]any{
				"status":  "error",
				"message": fmt.Sprintf("Item dengan id %d tidak ditemukan.", idVal),
			})
			return
		}

		switch r.Method {
		case http.MethodGet:
			g.respondAndRecord(r.Context(), w, user.ID, challengeID, r.Method, subPath, hasValidToken, r.URL.Query(), http.StatusOK, map[string]any{
				"status": "success",
				"data":   state.Items[idx],
			})
			return
		case http.MethodPut, http.MethodPatch:
			for k, v := range bodyMap {
				if k != "id" {
					state.Items[idx][k] = v
				}
			}
			_ = g.saveState(r.Context(), user.ID, challengeID, state)
			g.respondAndRecord(r.Context(), w, user.ID, challengeID, r.Method, subPath, hasValidToken, r.URL.Query(), http.StatusOK, map[string]any{
				"status":  "success",
				"message": "Data berhasil diperbarui.",
				"data":    state.Items[idx],
			})
			return
		case http.MethodDelete:
			state.Items = append(state.Items[:idx], state.Items[idx+1:]...)
			_ = g.saveState(r.Context(), user.ID, challengeID, state)
			g.respondAndRecord(r.Context(), w, user.ID, challengeID, r.Method, subPath, hasValidToken, r.URL.Query(), http.StatusOK, map[string]any{
				"status":  "success",
				"message": "Data berhasil dihapus.",
			})
			return
		}
	}

	g.respondAndRecord(r.Context(), w, user.ID, challengeID, r.Method, subPath, hasValidToken, r.URL.Query(), http.StatusNotFound, map[string]any{
		"status":  "error",
		"message": "Endpoint tidak dikenal pada latihan ini.",
	})
}

func (g *HTTPGrader) HandleResetMock(w http.ResponseWriter, r *http.Request) {
	user, _ := auth.UserFromContext(r.Context())
	challengeID := chi.URLParam(r, "challengeId")
	_ = g.rdb.Del(r.Context(), mockStateKey(user.ID, challengeID), mockTraceKey(user.ID, challengeID)).Err()
	httputil.JSON(w, http.StatusOK, map[string]any{"reset": true})
}

func (g *HTTPGrader) Evaluate(ctx context.Context, job models.EvaluationJob) models.EvaluationResult {
	start := time.Now()
	result := models.EvaluationResult{
		SubmissionID:  job.SubmissionID,
		Status:        "error",
		MaxScore:      100,
		RubricResults: []models.RubricResult{},
	}

	graderDirRel, _ := job.GraderConfig["graderDir"].(string)
	graderDir := filepath.Join(g.contentDir, graderDirRel)
	specBytes, err := os.ReadFile(filepath.Join(graderDir, "spec.json"))
	if err != nil {
		result.RuntimeOutput.Stderr = "Berkas spec.json evaluasi HTTP tidak ditemukan."
		return result
	}
	var spec httpSpec
	if err := json.Unmarshal(specBytes, &spec); err != nil {
		result.RuntimeOutput.Stderr = "Format spec.json evaluasi HTTP tidak valid."
		return result
	}
	if spec.MaxScore > 0 {
		result.MaxScore = spec.MaxScore
	}

	traceBytes, err := g.rdb.LRange(ctx, mockTraceKey(job.UserID, job.ChallengeID), 0, 200).Result()
	if err != nil {
		traceBytes = nil
	}
	traces := make([]httpTraceEntry, 0, len(traceBytes))
	for _, raw := range traceBytes {
		var entry httpTraceEntry
		if json.Unmarshal([]byte(raw), &entry) == nil {
			traces = append(traces, entry)
		}
	}

	result.RuntimeOutput.TraceCount = len(traces)

	totalScore := 0
	for _, crit := range spec.Criteria {
		passed := false
		for _, tr := range traces {
			pathMatch := strings.HasPrefix(tr.Path, crit.PathPrefix)
			if crit.ExactPath != "" {
				pathMatch = tr.Path == crit.ExactPath
			}
			queryMatch := true
			if crit.RequiredQueryKey != "" {
				val, ok := tr.Query[crit.RequiredQueryKey]
				if !ok || strings.TrimSpace(val) == "" {
					queryMatch = false
				} else if crit.RequiredQueryValue != "" && !strings.EqualFold(val, crit.RequiredQueryValue) {
					queryMatch = false
				}
			}
			if strings.EqualFold(tr.Method, crit.Method) &&
				pathMatch &&
				queryMatch &&
				tr.Status == crit.ExpectedStatus &&
				(!crit.RequireAuth || tr.UsedAuthToken) {
				passed = true
				break
			}
		}

		score := 0
		feedback := crit.FailFeedback
		if passed {
			score = crit.Weight
			totalScore += crit.Weight
			feedback = crit.PassFeedback
		}
		result.RubricResults = append(result.RubricResults, models.RubricResult{
			CriteriaID: crit.ID,
			Title:      crit.Title,
			TopicTag:   crit.TopicTag,
			Passed:     passed,
			Score:      score,
			MaxScore:   crit.Weight,
			Feedback:   feedback,
		})
	}

	result.Score = totalScore
	switch {
	case totalScore >= result.MaxScore:
		result.Status = "passed"
	case totalScore > 0:
		result.Status = "partial"
	default:
		result.Status = "failed"
	}
	result.ExecutionTimeMs = int(time.Since(start).Milliseconds())
	return result
}

func (g *HTTPGrader) lookupGraderDir(ctx context.Context, challengeID string) (string, error) {
	var graderRaw []byte
	err := g.db.QueryRow(ctx, `SELECT grader_config FROM challenges WHERE id = $1`, challengeID).Scan(&graderRaw)
	if err != nil {
		return "", err
	}
	var cfg map[string]any
	if err := json.Unmarshal(graderRaw, &cfg); err != nil {
		return "", err
	}
	rel, _ := cfg["graderDir"].(string)
	if rel == "" {
		return "", fmt.Errorf("missing graderDir")
	}
	return filepath.Join(g.contentDir, rel), nil
}

func (g *HTTPGrader) loadOrInitState(ctx context.Context, userID, challengeID, graderDir string) (*mockState, error) {
	raw, err := g.rdb.Get(ctx, mockStateKey(userID, challengeID)).Result()
	if err == nil {
		var st mockState
		if json.Unmarshal([]byte(raw), &st) == nil {
			return &st, nil
		}
	}

	seedBytes, err := os.ReadFile(filepath.Join(graderDir, "mock_seed.json"))
	if err != nil {
		return nil, err
	}
	var st mockState
	if err := json.Unmarshal(seedBytes, &st); err != nil {
		return nil, err
	}
	if st.Tokens == nil {
		st.Tokens = map[string]string{}
	}
	_ = g.saveState(ctx, userID, challengeID, &st)
	return &st, nil
}

func (g *HTTPGrader) saveState(ctx context.Context, userID, challengeID string, st *mockState) error {
	b, err := json.Marshal(st)
	if err != nil {
		return err
	}
	return g.rdb.Set(ctx, mockStateKey(userID, challengeID), string(b), 24*time.Hour).Err()
}

func (g *HTTPGrader) respondAndRecord(
	ctx context.Context,
	w http.ResponseWriter,
	userID, challengeID, method, path string,
	usedAuth bool,
	query map[string][]string,
	status int,
	payload map[string]any,
) {
	flatQ := map[string]string{}
	for k, v := range query {
		if len(v) > 0 {
			flatQ[k] = v[0]
		}
	}
	entry := httpTraceEntry{
		Method:        method,
		Path:          path,
		Status:        status,
		UsedAuthToken: usedAuth,
		Query:         flatQ,
		Timestamp:     time.Now(),
	}
	if b, err := json.Marshal(entry); err == nil {
		key := mockTraceKey(userID, challengeID)
		_ = g.rdb.RPush(ctx, key, string(b)).Err()
		_ = g.rdb.Expire(ctx, key, 24*time.Hour).Err()
	}
	httputil.JSON(w, status, payload)
}

func (s *mockState) isProtected(path string) bool {
	if !s.RequireAuth {
		return false
	}
	for _, p := range s.ProtectedPaths {
		if strings.HasPrefix(path, p) {
			return true
		}
	}
	return false
}

func (s *mockState) isAdminOnly(path string) bool {
	for _, p := range s.AdminOnlyPaths {
		if strings.HasPrefix(path, p) {
			return true
		}
	}
	return false
}

func (s *mockState) userRole(email string) string {
	for _, u := range s.Users {
		if strings.EqualFold(u["email"], email) {
			if r := u["role"]; r != "" {
				return r
			}
			return "student"
		}
	}
	return "student"
}

func filterItems(items []map[string]any, q map[string][]string) []map[string]any {
	if len(q) == 0 {
		return items
	}
	out := make([]map[string]any, 0, len(items))
	for _, item := range items {
		match := true
		for k, vals := range q {
			if len(vals) == 0 || vals[0] == "" {
				continue
			}
			v, ok := item[k]
			if !ok || !strings.Contains(strings.ToLower(fmt.Sprintf("%v", v)), strings.ToLower(vals[0])) {
				match = false
				break
			}
		}
		if match {
			out = append(out, item)
		}
	}
	return out
}

func toFloat(v any) float64 {
	switch t := v.(type) {
	case float64:
		return t
	case int:
		return float64(t)
	case int64:
		return float64(t)
	default:
		return 0
	}
}

func mockStateKey(userID, challengeID string) string {
	return fmt.Sprintf("http_mock:%s:%s", userID, challengeID)
}

func mockTraceKey(userID, challengeID string) string {
	return fmt.Sprintf("http_trace:%s:%s", userID, challengeID)
}
