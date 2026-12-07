package courses

import (
	"encoding/json"
	"errors"
	"net/http"

	"github.com/fzrilsh/webtech-forge/backend/internal/auth"
	"github.com/fzrilsh/webtech-forge/backend/internal/httputil"
	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Handler struct {
	db         *pgxpool.Pool
	contentDir string
}

func NewHandler(db *pgxpool.Pool, contentDir string) *Handler {
	return &Handler{db: db, contentDir: contentDir}
}

type CourseSummary struct {
	ID                  string   `json:"id"`
	Slug                string   `json:"slug"`
	Title               string   `json:"title"`
	Description         string   `json:"description"`
	TotalChallenges     int      `json:"totalChallenges"`
	CompletedChallenges int      `json:"completedChallenges"`
	NextChallengeID     string   `json:"nextChallengeId,omitempty"`
	NextChallengeTitle  string   `json:"nextChallengeTitle,omitempty"`
	SandboxProviders    []string `json:"sandboxProviders"`
}

func (h *Handler) HandleListCourses(w http.ResponseWriter, r *http.Request) {
	user, _ := auth.UserFromContext(r.Context())
	rows, err := h.db.Query(r.Context(), `
		SELECT
			c.id, c.slug, c.title, c.description, c.sandbox_providers,
			COUNT(ch.id) AS total_challenges,
			COUNT(ch.id) FILTER (WHERE COALESCE(best.best_score, 0) >= ch.max_score) AS completed_challenges
		FROM courses c
		LEFT JOIN modules m ON m.course_id = c.id
		LEFT JOIN challenges ch ON ch.module_id = m.id
		LEFT JOIN LATERAL (
			SELECT MAX(s.score) AS best_score
			FROM submissions s
			WHERE s.user_id = $1 AND s.challenge_id = ch.id
		) best ON true
		WHERE c.is_published = TRUE
		GROUP BY c.id
		ORDER BY c.order_index ASC, c.created_at ASC
	`, user.ID)
	if err != nil {
		httputil.Error(w, http.StatusInternalServerError, "Gagal memuat daftar kursus.")
		return
	}
	defer rows.Close()

	list := make([]CourseSummary, 0)
	for rows.Next() {
		var item CourseSummary
		var providersRaw []byte
		if err := rows.Scan(&item.ID, &item.Slug, &item.Title, &item.Description, &providersRaw, &item.TotalChallenges, &item.CompletedChallenges); err != nil {
			httputil.Error(w, http.StatusInternalServerError, "Gagal membaca data kursus.")
			return
		}
		_ = json.Unmarshal(providersRaw, &item.SandboxProviders)

		_ = h.db.QueryRow(r.Context(), `
			SELECT ch.id, ch.title
			FROM challenges ch
			JOIN modules m ON m.id = ch.module_id
			LEFT JOIN LATERAL (
				SELECT MAX(s.score) AS best_score
				FROM submissions s
				WHERE s.user_id = $1 AND s.challenge_id = ch.id
			) best ON true
			WHERE m.course_id = $2
			  AND COALESCE(best.best_score, 0) < ch.max_score
			ORDER BY m.order_index ASC, ch.order_index ASC
			LIMIT 1
		`, user.ID, item.ID).Scan(&item.NextChallengeID, &item.NextChallengeTitle)

		list = append(list, item)
	}

	httputil.JSON(w, http.StatusOK, map[string]any{"courses": list})
}

type ChallengeListItem struct {
	ID          string   `json:"id"`
	Slug        string   `json:"slug"`
	Title       string   `json:"title"`
	Summary     string   `json:"summary"`
	TopicTags   []string `json:"topicTags"`
	MaxScore    int      `json:"maxScore"`
	BestScore   int      `json:"bestScore"`
	Attempts    int      `json:"attempts"`
	IsCompleted bool     `json:"isCompleted"`
	OrderIndex  int      `json:"orderIndex"`
}

type ModuleDetail struct {
	ID               string              `json:"id"`
	Slug             string              `json:"slug"`
	Title            string              `json:"title"`
	Description      string              `json:"description"`
	CompanionSandbox *string             `json:"companionSandbox,omitempty"`
	OrderIndex       int                 `json:"orderIndex"`
	Challenges       []ChallengeListItem `json:"challenges"`
}

func (h *Handler) HandleGetCourse(w http.ResponseWriter, r *http.Request) {
	user, _ := auth.UserFromContext(r.Context())
	slug := chi.URLParam(r, "slug")

	var courseID, title, description string
	var providersRaw []byte
	err := h.db.QueryRow(r.Context(), `
		SELECT id, title, description, sandbox_providers
		FROM courses
		WHERE slug = $1 AND is_published = TRUE
	`, slug).Scan(&courseID, &title, &description, &providersRaw)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			httputil.Error(w, http.StatusNotFound, "Kursus tidak ditemukan.")
			return
		}
		httputil.Error(w, http.StatusInternalServerError, "Gagal memuat detail kursus.")
		return
	}
	var providers []string
	_ = json.Unmarshal(providersRaw, &providers)

	modRows, err := h.db.Query(r.Context(), `
		SELECT id, slug, title, description, companion_sandbox, order_index
		FROM modules
		WHERE course_id = $1
		ORDER BY order_index ASC
	`, courseID)
	if err != nil {
		httputil.Error(w, http.StatusInternalServerError, "Gagal memuat modul kursus.")
		return
	}
	defer modRows.Close()

	modules := make([]ModuleDetail, 0)
	moduleIdx := map[string]int{}
	for modRows.Next() {
		var m ModuleDetail
		if err := modRows.Scan(&m.ID, &m.Slug, &m.Title, &m.Description, &m.CompanionSandbox, &m.OrderIndex); err != nil {
			httputil.Error(w, http.StatusInternalServerError, "Gagal membaca data modul.")
			return
		}
		m.Challenges = []ChallengeListItem{}
		moduleIdx[m.ID] = len(modules)
		modules = append(modules, m)
	}

	chlRows, err := h.db.Query(r.Context(), `
		SELECT
			ch.id, ch.module_id, ch.slug, ch.title, ch.summary, ch.topic_tags,
			ch.max_score, ch.order_index,
			COALESCE(MAX(s.score), 0) AS best_score,
			COUNT(s.id) AS attempts
		FROM challenges ch
		JOIN modules m ON m.id = ch.module_id
		LEFT JOIN submissions s ON s.challenge_id = ch.id AND s.user_id = $1
		WHERE m.course_id = $2
		GROUP BY ch.id
		ORDER BY ch.order_index ASC
	`, user.ID, courseID)
	if err != nil {
		httputil.Error(w, http.StatusInternalServerError, "Gagal memuat daftar latihan.")
		return
	}
	defer chlRows.Close()

	for chlRows.Next() {
		var item ChallengeListItem
		var moduleID string
		var tagsRaw []byte
		if err := chlRows.Scan(&item.ID, &moduleID, &item.Slug, &item.Title, &item.Summary, &tagsRaw, &item.MaxScore, &item.OrderIndex, &item.BestScore, &item.Attempts); err != nil {
			httputil.Error(w, http.StatusInternalServerError, "Gagal membaca daftar latihan.")
			return
		}
		_ = json.Unmarshal(tagsRaw, &item.TopicTags)
		item.IsCompleted = item.BestScore >= item.MaxScore
		if idx, ok := moduleIdx[moduleID]; ok {
			modules[idx].Challenges = append(modules[idx].Challenges, item)
		}
	}

	httputil.JSON(w, http.StatusOK, map[string]any{
		"course": map[string]any{
			"id":               courseID,
			"slug":             slug,
			"title":            title,
			"description":      description,
			"sandboxProviders": providers,
			"modules":          modules,
		},
	})
}

func (h *Handler) HandleGetChallenge(w http.ResponseWriter, r *http.Request) {
	user, _ := auth.UserFromContext(r.Context())
	challengeID := chi.URLParam(r, "id")

	var (
		id, slug, title, summary, instructionMd, workspaceType, evaluatorType, executionPlane string
		moduleID, moduleTitle, moduleSlug, courseSlug, courseTitle                          string
		companionSandbox, requiresSandbox                                                   *string
		topicRaw, editableRaw, starterRaw, referenceRaw, hintsRaw, graderRaw                []byte
		maxScore                                                                            int
	)

	err := h.db.QueryRow(r.Context(), `
		SELECT
			ch.id, ch.slug, ch.title, ch.summary, ch.topic_tags,
			ch.instruction_md, ch.workspace_type, ch.evaluator_type, ch.execution_plane,
			ch.requires_sandbox, ch.editable_files, ch.starter_files, ch.reference_files,
			ch.editor_hints, ch.grader_config, ch.max_score,
			m.id, m.title, m.slug, m.companion_sandbox,
			c.slug, c.title
		FROM challenges ch
		JOIN modules m ON m.id = ch.module_id
		JOIN courses c ON c.id = m.course_id
		WHERE ch.id = $1
	`, challengeID).Scan(
		&id, &slug, &title, &summary, &topicRaw,
		&instructionMd, &workspaceType, &evaluatorType, &executionPlane,
		&requiresSandbox, &editableRaw, &starterRaw, &referenceRaw,
		&hintsRaw, &graderRaw, &maxScore,
		&moduleID, &moduleTitle, &moduleSlug, &companionSandbox,
		&courseSlug, &courseTitle,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			httputil.Error(w, http.StatusNotFound, "Latihan tidak ditemukan.")
			return
		}
		httputil.Error(w, http.StatusInternalServerError, "Gagal memuat detail latihan.")
		return
	}

	var topicTags []string
	var editableFiles []string
	var starterFiles map[string]string
	var referenceFiles map[string]string
	var editorHints map[string]any
	var graderConfig map[string]any
	_ = json.Unmarshal(topicRaw, &topicTags)
	_ = json.Unmarshal(editableRaw, &editableFiles)
	_ = json.Unmarshal(starterRaw, &starterFiles)
	_ = json.Unmarshal(referenceRaw, &referenceFiles)
	_ = json.Unmarshal(hintsRaw, &editorHints)
	_ = json.Unmarshal(graderRaw, &graderConfig)

	// Load saved draft if any
	var draftFiles map[string]string
	var draftRaw []byte
	if err := h.db.QueryRow(r.Context(), `
		SELECT files FROM user_drafts WHERE user_id = $1 AND challenge_id = $2
	`, user.ID, challengeID).Scan(&draftRaw); err == nil {
		_ = json.Unmarshal(draftRaw, &draftFiles)
	}

	// Load previous/next challenge IDs for smooth navigation
	var prevID, nextID string
	_ = h.db.QueryRow(r.Context(), `
		WITH ordered AS (
			SELECT ch.id,
				LAG(ch.id) OVER (ORDER BY m.order_index, ch.order_index) AS prev_id,
				LEAD(ch.id) OVER (ORDER BY m.order_index, ch.order_index) AS next_id
			FROM challenges ch
			JOIN modules m ON m.id = ch.module_id
			JOIN courses c ON c.id = m.course_id
			WHERE c.slug = $1
		)
		SELECT COALESCE(prev_id::text, ''), COALESCE(next_id::text, '') FROM ordered WHERE id = $2
	`, courseSlug, challengeID).Scan(&prevID, &nextID)

	// Safe subset of graderConfig exposed to client (e.g. http endpoints documentation, never answers)
	publicConfig := map[string]any{}
	if httpPreset, ok := graderConfig["httpPreset"]; ok {
		publicConfig["httpPreset"] = httpPreset
	}

	httputil.JSON(w, http.StatusOK, map[string]any{
		"challenge": map[string]any{
			"id":               id,
			"slug":             slug,
			"title":            title,
			"summary":          summary,
			"topicTags":        topicTags,
			"instructionMd":    instructionMd,
			"workspaceType":    workspaceType,
			"evaluatorType":    evaluatorType,
			"executionPlane":   executionPlane,
			"requiresSandbox":  requiresSandbox,
			"companionSandbox": companionSandbox,
			"editableFiles":    editableFiles,
			"starterFiles":     starterFiles,
			"referenceFiles":   referenceFiles,
			"draftFiles":       draftFiles,
			"editorHints":      editorHints,
			"publicConfig":     publicConfig,
			"maxScore":         maxScore,
			"module": map[string]any{
				"id":    moduleID,
				"slug":  moduleSlug,
				"title": moduleTitle,
			},
			"course": map[string]any{
				"slug":  courseSlug,
				"title": courseTitle,
			},
			"prevChallengeId": prevID,
			"nextChallengeId": nextID,
		},
	})
}

type saveDraftReq struct {
	Files map[string]string `json:"files"`
}

func (h *Handler) HandleSaveDraft(w http.ResponseWriter, r *http.Request) {
	user, _ := auth.UserFromContext(r.Context())
	challengeID := chi.URLParam(r, "id")

	var req saveDraftReq
	if err := httputil.DecodeJSON(r, &req); err != nil {
		httputil.Error(w, http.StatusBadRequest, "Format draft tidak valid.")
		return
	}

	raw, _ := json.Marshal(req.Files)
	_, err := h.db.Exec(r.Context(), `
		INSERT INTO user_drafts (user_id, challenge_id, files, updated_at)
		VALUES ($1, $2, $3, NOW())
		ON CONFLICT (user_id, challenge_id) DO UPDATE SET
			files = EXCLUDED.files,
			updated_at = NOW()
	`, user.ID, challengeID, raw)
	if err != nil {
		httputil.Error(w, http.StatusInternalServerError, "Gagal menyimpan draft.")
		return
	}

	httputil.JSON(w, http.StatusOK, map[string]any{"saved": true})
}

func (h *Handler) HandleSyncCourses(w http.ResponseWriter, r *http.Request) {
	count, err := SyncFromDirectory(r.Context(), h.db, h.contentDir)
	if err != nil {
		httputil.Error(w, http.StatusInternalServerError, "Gagal menyinkronkan kursus: "+err.Error())
		return
	}
	httputil.JSON(w, http.StatusOK, map[string]any{
		"syncedChallenges": count,
	})
}
