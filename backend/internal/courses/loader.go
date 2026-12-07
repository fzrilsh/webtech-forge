package courses

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"sort"

	"github.com/jackc/pgx/v5/pgxpool"
)

type CourseManifest struct {
	Slug             string   `json:"slug"`
	Title            string   `json:"title"`
	Description      string   `json:"description"`
	IsPublished      bool     `json:"isPublished"`
	SandboxProviders []string `json:"sandboxProviders"`
	OrderIndex       int      `json:"orderIndex"`
}

type ModuleManifest struct {
	Slug             string `json:"slug"`
	Title            string `json:"title"`
	Description      string `json:"description"`
	CompanionSandbox string `json:"companionSandbox"`
	OrderIndex       int    `json:"orderIndex"`
}

type ChallengeManifest struct {
	Slug            string         `json:"slug"`
	Title           string         `json:"title"`
	Summary         string         `json:"summary"`
	Difficulty      string         `json:"difficulty"`
	TopicTags       []string       `json:"topicTags"`
	WorkspaceType   string         `json:"workspaceType"`
	EvaluatorType   string         `json:"evaluatorType"`
	ExecutionPlane  string         `json:"executionPlane"`
	RequiresSandbox string         `json:"requiresSandbox"`
	EditableFiles   []string       `json:"editableFiles"`
	EditorHints     map[string]any `json:"editorHints"`
	GraderConfig    map[string]any `json:"graderConfig"`
	MaxScore        int            `json:"maxScore"`
	OrderIndex      int            `json:"orderIndex"`
}

func SyncFromDirectory(ctx context.Context, db *pgxpool.Pool, contentDir string) (int, error) {
	coursesRoot := filepath.Join(contentDir, "courses")
	entries, err := os.ReadDir(coursesRoot)
	if err != nil {
		if os.IsNotExist(err) {
			return 0, nil
		}
		return 0, fmt.Errorf("read courses dir: %w", err)
	}

	syncedChallenges := 0
	for _, courseEntry := range entries {
		if !courseEntry.IsDir() {
			continue
		}
		courseDir := filepath.Join(coursesRoot, courseEntry.Name())
		manifestBytes, err := os.ReadFile(filepath.Join(courseDir, "course.json"))
		if err != nil {
			continue
		}
		var cm CourseManifest
		if err := json.Unmarshal(manifestBytes, &cm); err != nil {
			return syncedChallenges, fmt.Errorf("parse course.json in %s: %w", courseDir, err)
		}
		if cm.Slug == "" {
			cm.Slug = courseEntry.Name()
		}
		providersJSON, _ := json.Marshal(cm.SandboxProviders)

		var courseID string
		err = db.QueryRow(ctx, `
			INSERT INTO courses (slug, title, description, is_published, sandbox_providers, order_index, updated_at)
			VALUES ($1, $2, $3, $4, $5, $6, NOW())
			ON CONFLICT (slug) DO UPDATE SET
				title = EXCLUDED.title,
				description = EXCLUDED.description,
				is_published = EXCLUDED.is_published,
				sandbox_providers = EXCLUDED.sandbox_providers,
				order_index = EXCLUDED.order_index,
				updated_at = NOW()
			RETURNING id
		`, cm.Slug, cm.Title, cm.Description, cm.IsPublished, providersJSON, cm.OrderIndex).Scan(&courseID)
		if err != nil {
			return syncedChallenges, fmt.Errorf("upsert course %s: %w", cm.Slug, err)
		}

		modulesDir := filepath.Join(courseDir, "modules")
		modEntries, err := os.ReadDir(modulesDir)
		if err != nil {
			continue
		}
		sort.Slice(modEntries, func(i, j int) bool { return modEntries[i].Name() < modEntries[j].Name() })

		for _, modEntry := range modEntries {
			if !modEntry.IsDir() {
				continue
			}
			modDir := filepath.Join(modulesDir, modEntry.Name())
			modBytes, err := os.ReadFile(filepath.Join(modDir, "module.json"))
			if err != nil {
				continue
			}
			var mm ModuleManifest
			if err := json.Unmarshal(modBytes, &mm); err != nil {
				return syncedChallenges, fmt.Errorf("parse module.json in %s: %w", modDir, err)
			}
			if mm.Slug == "" {
				mm.Slug = modEntry.Name()
			}
			var companion *string
			if mm.CompanionSandbox != "" {
				companion = &mm.CompanionSandbox
			}

			var moduleID string
			err = db.QueryRow(ctx, `
				INSERT INTO modules (course_id, slug, title, description, companion_sandbox, order_index)
				VALUES ($1, $2, $3, $4, $5, $6)
				ON CONFLICT (course_id, slug) DO UPDATE SET
					title = EXCLUDED.title,
					description = EXCLUDED.description,
					companion_sandbox = EXCLUDED.companion_sandbox,
					order_index = EXCLUDED.order_index
				RETURNING id
			`, courseID, mm.Slug, mm.Title, mm.Description, companion, mm.OrderIndex).Scan(&moduleID)
			if err != nil {
				return syncedChallenges, fmt.Errorf("upsert module %s: %w", mm.Slug, err)
			}

			chlEntries, err := os.ReadDir(modDir)
			if err != nil {
				continue
			}
			sort.Slice(chlEntries, func(i, j int) bool { return chlEntries[i].Name() < chlEntries[j].Name() })
			syncedSlugs := make([]string, 0, len(chlEntries))

			for _, chlEntry := range chlEntries {
				if !chlEntry.IsDir() {
					continue
				}
				chlDir := filepath.Join(modDir, chlEntry.Name())
				chlBytes, err := os.ReadFile(filepath.Join(chlDir, "challenge.json"))
				if err != nil {
					continue
				}
				var ch ChallengeManifest
				if err := json.Unmarshal(chlBytes, &ch); err != nil {
					return syncedChallenges, fmt.Errorf("parse challenge.json in %s: %w", chlDir, err)
				}
				if ch.Slug == "" {
					ch.Slug = chlEntry.Name()
				}
				if ch.Difficulty == "" {
					ch.Difficulty = "basic"
				}
				if ch.ExecutionPlane == "" {
					ch.ExecutionPlane = "server"
				}
				if ch.MaxScore <= 0 {
					ch.MaxScore = 100
				}

				instructionBytes, err := os.ReadFile(filepath.Join(chlDir, "instruction.md"))
				if err != nil {
					return syncedChallenges, fmt.Errorf("read instruction.md in %s: %w", chlDir, err)
				}

				starterFiles, err := readFilesTree(filepath.Join(chlDir, "starter"))
				if err != nil {
					return syncedChallenges, fmt.Errorf("read starter files in %s: %w", chlDir, err)
				}

				referenceFiles, err := readFilesTree(filepath.Join(chlDir, "reference"))
				if err != nil {
					return syncedChallenges, fmt.Errorf("read reference files in %s: %w", chlDir, err)
				}

				if len(ch.EditableFiles) == 0 {
					for k := range starterFiles {
						ch.EditableFiles = append(ch.EditableFiles, k)
					}
					sort.Strings(ch.EditableFiles)
				}

				if ch.EditorHints == nil {
					ch.EditorHints = map[string]any{}
				}
				if ch.GraderConfig == nil {
					ch.GraderConfig = map[string]any{}
				}

				// Relative paths for grader config
				relBase := filepath.ToSlash(filepath.Join("courses", courseEntry.Name(), "modules", modEntry.Name(), chlEntry.Name(), "grader"))
				ch.GraderConfig["graderDir"] = relBase
				ch.GraderConfig["challengeDir"] = filepath.ToSlash(filepath.Join("courses", courseEntry.Name(), "modules", modEntry.Name(), chlEntry.Name()))

				// For SQL tasks, auto-extract schema from grader/seed.sql for Monaco IntelliSense
				if seedBytes, err := os.ReadFile(filepath.Join(chlDir, "grader", "seed.sql")); err == nil {
					if tables := ExtractSQLSchema(string(seedBytes)); len(tables) > 0 {
						ch.EditorHints["schema"] = tables
					}
				}

				// For React preview tasks, attach mockRoutes from grader/previewMocks.json if present
				if mockBytes, err := os.ReadFile(filepath.Join(chlDir, "grader", "previewMocks.json")); err == nil {
					var mockObj any
					if json.Unmarshal(mockBytes, &mockObj) == nil {
						ch.EditorHints["previewMocks"] = mockObj
					}
				}

				var reqSandbox *string
				if ch.RequiresSandbox != "" {
					reqSandbox = &ch.RequiresSandbox
				}

				topicTagsJSON, _ := json.Marshal(ch.TopicTags)
				editableJSON, _ := json.Marshal(ch.EditableFiles)
				starterJSON, _ := json.Marshal(starterFiles)
				referenceJSON, _ := json.Marshal(referenceFiles)
				hintsJSON, _ := json.Marshal(ch.EditorHints)
				graderJSON, _ := json.Marshal(ch.GraderConfig)

				_, err = db.Exec(ctx, `
					INSERT INTO challenges (
						module_id, slug, title, summary, difficulty, topic_tags,
						instruction_md, workspace_type, evaluator_type, execution_plane,
						requires_sandbox, editable_files, starter_files, reference_files,
						editor_hints, grader_config, max_score, order_index
					) VALUES (
						$1, $2, $3, $4, $5, $6,
						$7, $8, $9, $10,
						$11, $12, $13, $14,
						$15, $16, $17, $18
					)
					ON CONFLICT (module_id, slug) DO UPDATE SET
						title = EXCLUDED.title,
						summary = EXCLUDED.summary,
						difficulty = EXCLUDED.difficulty,
						topic_tags = EXCLUDED.topic_tags,
						instruction_md = EXCLUDED.instruction_md,
						workspace_type = EXCLUDED.workspace_type,
						evaluator_type = EXCLUDED.evaluator_type,
						execution_plane = EXCLUDED.execution_plane,
						requires_sandbox = EXCLUDED.requires_sandbox,
						editable_files = EXCLUDED.editable_files,
						starter_files = EXCLUDED.starter_files,
						reference_files = EXCLUDED.reference_files,
						editor_hints = EXCLUDED.editor_hints,
						grader_config = EXCLUDED.grader_config,
						max_score = EXCLUDED.max_score,
						order_index = EXCLUDED.order_index
				`, moduleID, ch.Slug, ch.Title, ch.Summary, ch.Difficulty, topicTagsJSON,
					string(instructionBytes), ch.WorkspaceType, ch.EvaluatorType, ch.ExecutionPlane,
					reqSandbox, editableJSON, starterJSON, referenceJSON,
					hintsJSON, graderJSON, ch.MaxScore, ch.OrderIndex)
				if err != nil {
					return syncedChallenges, fmt.Errorf("upsert challenge %s: %w", ch.Slug, err)
				}
				syncedSlugs = append(syncedSlugs, ch.Slug)
				syncedChallenges++
			}

			if len(syncedSlugs) > 0 {
				_, _ = db.Exec(ctx, `
					DELETE FROM challenges
					WHERE module_id = $1 AND NOT (slug = ANY($2))
				`, moduleID, syncedSlugs)
			}
		}
	}

	return syncedChallenges, nil
}

func readFilesTree(root string) (map[string]string, error) {
	files := map[string]string{}
	info, err := os.Stat(root)
	if err != nil {
		if os.IsNotExist(err) {
			return files, nil
		}
		return nil, err
	}
	if !info.IsDir() {
		return files, nil
	}

	err = filepath.WalkDir(root, func(path string, d os.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		if d.IsDir() {
			return nil
		}
		rel, err := filepath.Rel(root, path)
		if err != nil {
			return err
		}
		b, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		files[filepath.ToSlash(rel)] = string(b)
		return nil
	})
	return files, err
}
