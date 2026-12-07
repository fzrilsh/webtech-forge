package main

import (
	"bytes"
	"context"
	"encoding/json"
	"encoding/xml"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"os"
	"os/exec"
	"os/signal"
	"path"
	"path/filepath"
	"strconv"
	"strings"
	"syscall"
	"time"

	"github.com/redis/go-redis/v9"
)

const (
	streamIn      = "stream:eval:laravel"
	streamOut     = "stream:eval:results"
	consumerGroup = "eval-laravel-group"
	laravelBase   = "/opt/laravel-base"
)

type EvaluationJob struct {
	SubmissionID  string            `json:"submissionId"`
	UserID        string            `json:"userId"`
	ChallengeID   string            `json:"challengeId"`
	EvaluatorType string            `json:"evaluatorType"`
	Mode          string            `json:"mode"`
	Files         map[string]string `json:"files"`
	EditableFiles []string          `json:"editableFiles"`
	GraderConfig  map[string]any    `json:"graderConfig"`
}

type RubricResult struct {
	CriteriaID string `json:"criteriaId"`
	Title      string `json:"title"`
	TopicTag   string `json:"topicTag,omitempty"`
	Passed     bool   `json:"passed"`
	Score      int    `json:"score"`
	MaxScore   int    `json:"maxScore"`
	Feedback   string `json:"feedback"`
}

type RuntimeOutput struct {
	Stdout string `json:"stdout,omitempty"`
	Stderr string `json:"stderr,omitempty"`
}

type EvaluationResult struct {
	SubmissionID    string         `json:"submissionId"`
	Status          string         `json:"status"`
	Score           int            `json:"score"`
	MaxScore        int            `json:"maxScore"`
	ExecutionTimeMs int            `json:"executionTimeMs"`
	RubricResults   []RubricResult `json:"rubricResults"`
	RuntimeOutput   RuntimeOutput  `json:"runtimeOutput"`
}

type rubricConfig struct {
	MaxScore int `json:"maxScore"`
	Criteria []struct {
		ID           string `json:"id"`
		Title        string `json:"title"`
		TopicTag     string `json:"topicTag"`
		TestMatch    string `json:"testMatch"`
		Weight       int    `json:"weight"`
		PassFeedback string `json:"passFeedback"`
		FailFeedback string `json:"failFeedback"`
	} `json:"criteria"`
}

type junitReport struct {
	TestSuites []junitSuite `xml:"testsuite"`
}

type junitSuite struct {
	Name       string          `xml:"name,attr"`
	TestSuites []junitSuite    `xml:"testsuite"`
	TestCases  []junitTestCase `xml:"testcase"`
}

type junitTestCase struct {
	Name    string        `xml:"name,attr"`
	Failure *junitMessage `xml:"failure"`
	Error   *junitMessage `xml:"error"`
}

type junitMessage struct {
	Message string `xml:"message,attr"`
	Body    string `xml:",chardata"`
}

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo}))
	redisURL := getEnv("REDIS_URL", "redis://redis:6379/0")
	contentDir := getEnv("CONTENT_DIR", "/app/content")
	concurrency, _ := strconv.Atoi(getEnv("WORKER_CONCURRENCY", "2"))
	if concurrency < 1 {
		concurrency = 2
	}

	opts, err := redis.ParseURL(redisURL)
	if err != nil {
		logger.Error("invalid redis url", "err", err)
		os.Exit(1)
	}
	rdb := redis.NewClient(opts)

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	for i := 0; i < 20; i++ {
		if rdb.Ping(ctx).Err() == nil {
			break
		}
		time.Sleep(time.Second)
	}
	_ = rdb.XGroupCreateMkStream(ctx, streamIn, consumerGroup, "0").Err()

	hostname, _ := os.Hostname()
	for i := 0; i < concurrency; i++ {
		consumerName := fmt.Sprintf("%s-%d", hostname, i+1)
		go runConsumer(ctx, rdb, contentDir, consumerName, logger)
	}

	logger.Info("eval-laravel worker ready", "concurrency", concurrency)
	<-ctx.Done()
	logger.Info("eval-laravel worker stopping")
}

func runConsumer(ctx context.Context, rdb *redis.Client, contentDir, consumer string, logger *slog.Logger) {
	for {
		if ctx.Err() != nil {
			return
		}
		streams, err := rdb.XReadGroup(ctx, &redis.XReadGroupArgs{
			Group:    consumerGroup,
			Consumer: consumer,
			Streams:  []string{streamIn, ">"},
			Count:    1,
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
				raw, _ := msg.Values["payload"].(string)
				if raw != "" {
					var job EvaluationJob
					if err := json.Unmarshal([]byte(raw), &job); err == nil {
						res := processJob(ctx, contentDir, job)
						outBytes, _ := json.Marshal(res)
						_ = rdb.XAdd(ctx, &redis.XAddArgs{
							Stream: streamOut,
							Values: map[string]any{"payload": string(outBytes)},
						}).Err()
					}
				}
				_ = rdb.XAck(ctx, streamIn, consumerGroup, msg.ID).Err()
			}
		}
	}
}

func processJob(ctx context.Context, contentDir string, job EvaluationJob) EvaluationResult {
	start := time.Now()
	res := EvaluationResult{
		SubmissionID:  job.SubmissionID,
		Status:        "error",
		MaxScore:      100,
		RubricResults: []RubricResult{},
	}

	workDir := filepath.Join("/dev/shm", "job_"+sanitizeID(job.SubmissionID))
	_ = os.RemoveAll(workDir)
	defer os.RemoveAll(workDir)

	if err := copyLaravelSkeleton(workDir); err != nil {
		res.RuntimeOutput.Stderr = "Gagal menyiapkan ruang kerja Laravel: " + err.Error()
		res.ExecutionTimeMs = int(time.Since(start).Milliseconds())
		return res
	}

	graderRel, _ := job.GraderConfig["graderDir"].(string)
	challengeRel, _ := job.GraderConfig["challengeDir"].(string)
	graderDir := filepath.Join(contentDir, graderRel)
	starterDir := filepath.Join(contentDir, challengeRel, "starter")

	// 1. Copy starter files, then grader/base files
	_ = copyDirOverlay(starterDir, workDir)
	_ = copyDirOverlay(filepath.Join(graderDir, "base"), workDir)

	// 2. Write student files strictly within editableFiles allowlist
	allowSet := map[string]bool{}
	for _, f := range job.EditableFiles {
		allowSet[path.Clean(strings.TrimPrefix(f, "/"))] = true
	}
	for k, content := range job.Files {
		if strings.Contains(k, "..") || strings.HasPrefix(k, "/") || strings.ContainsRune(k, '\\') {
			res.RuntimeOutput.Stderr = "Nama berkas tidak valid."
			return res
		}
		clean := path.Clean(k)
		if !allowSet[clean] {
			continue
		}
		dest := filepath.Join(workDir, filepath.FromSlash(clean))
		_ = os.MkdirAll(filepath.Dir(dest), 0o755)
		_ = os.WriteFile(dest, []byte(content), 0o644)
	}

	// 3. Copy official Feature tests into tests/Feature
	_ = os.RemoveAll(filepath.Join(workDir, "tests", "Feature"))
	_ = os.MkdirAll(filepath.Join(workDir, "tests", "Feature"), 0o755)
	_ = copyDirOverlay(filepath.Join(graderDir, "tests"), filepath.Join(workDir, "tests", "Feature"))

	rubricBytes, err := os.ReadFile(filepath.Join(graderDir, "rubric.json"))
	if err != nil {
		res.RuntimeOutput.Stderr = "Berkas rubric.json tidak ditemukan."
		return res
	}
	var rubric rubricConfig
	if err := json.Unmarshal(rubricBytes, &rubric); err != nil {
		res.RuntimeOutput.Stderr = "Format rubric.json tidak valid."
		return res
	}
	if rubric.MaxScore > 0 {
		res.MaxScore = rubric.MaxScore
	}

	junitPath := filepath.Join(workDir, "junit.xml")
	runCtx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()

	cmd := exec.CommandContext(runCtx, "php", "-c", "/etc/php/sandbox.ini", "vendor/pestphp/pest/bin/pest", "--no-coverage", "--log-junit", junitPath)
	cmd.Dir = workDir
	// Clean environment: NEVER inherit host secrets
	cmd.Env = []string{
		"PATH=/usr/local/bin:/usr/bin:/bin",
		"HOME=/tmp",
		"APP_ENV=testing",
		"DB_CONNECTION=sqlite",
		"DB_DATABASE=:memory:",
		"CACHE_STORE=array",
		"SESSION_DRIVER=array",
		"QUEUE_CONNECTION=sync",
	}
	cmd.SysProcAttr = &syscall.SysProcAttr{Setpgid: true}

	var stdoutBuf, stderrBuf bytes.Buffer
	cmd.Stdout = &stdoutBuf
	cmd.Stderr = &stderrBuf

	if err := cmd.Start(); err != nil {
		res.RuntimeOutput.Stderr = "Gagal menjalankan PHP Pest: " + err.Error()
		return res
	}

	done := make(chan error, 1)
	go func() { done <- cmd.Wait() }()

	var runErr error
	select {
	case runErr = <-done:
	case <-runCtx.Done():
		if cmd.Process != nil {
			_ = syscall.Kill(-cmd.Process.Pid, syscall.SIGKILL)
		}
		res.Status = "timeout"
		res.RuntimeOutput.Stderr = "Waktu eksekusi kode Laravel melebihi batas 10 detik."
		res.ExecutionTimeMs = int(time.Since(start).Milliseconds())
		return res
	}

	res.RuntimeOutput.Stdout = truncate(stdoutBuf.String(), 8000)
	res.RuntimeOutput.Stderr = truncate(stderrBuf.String(), 8000)

	junitBytes, jErr := os.ReadFile(junitPath)
	if jErr != nil {
		res.Status = "error"
		if res.RuntimeOutput.Stderr == "" && runErr != nil {
			res.RuntimeOutput.Stderr = truncate(stdoutBuf.String(), 4000)
		}
		res.ExecutionTimeMs = int(time.Since(start).Milliseconds())
		return res
	}

	var report junitReport
	if err := xml.Unmarshal(junitBytes, &report); err != nil {
		res.Status = "error"
		res.RuntimeOutput.Stderr = "Gagal membaca hasil pengujian JUnit: " + err.Error()
		res.ExecutionTimeMs = int(time.Since(start).Milliseconds())
		return res
	}

	cases := collectTestCases(report.TestSuites)
	totalScore := 0
	for _, crit := range rubric.Criteria {
		passed := false
		var failDetail string
		for _, tc := range cases {
			if strings.Contains(strings.ToLower(tc.Name), strings.ToLower(crit.TestMatch)) {
				if tc.Failure == nil && tc.Error == nil {
					passed = true
				} else if tc.Failure != nil {
					failDetail = tc.Failure.Message
				} else if tc.Error != nil {
					failDetail = tc.Error.Message
				}
				break
			}
		}

		score := 0
		fb := crit.FailFeedback
		if passed {
			score = crit.Weight
			totalScore += crit.Weight
			fb = crit.PassFeedback
		} else if failDetail != "" && fb == "" {
			fb = failDetail
		}

		res.RubricResults = append(res.RubricResults, RubricResult{
			CriteriaID: crit.ID,
			Title:      crit.Title,
			TopicTag:   crit.TopicTag,
			Passed:     passed,
			Score:      score,
			MaxScore:   crit.Weight,
			Feedback:   fb,
		})
	}

	res.Score = totalScore
	switch {
	case totalScore >= res.MaxScore:
		res.Status = "passed"
	case totalScore > 0:
		res.Status = "partial"
	default:
		res.Status = "failed"
	}
	res.ExecutionTimeMs = int(time.Since(start).Milliseconds())
	return res
}

func collectTestCases(suites []junitSuite) []junitTestCase {
	var out []junitTestCase
	for _, s := range suites {
		out = append(out, s.TestCases...)
		if len(s.TestSuites) > 0 {
			out = append(out, collectTestCases(s.TestSuites)...)
		}
	}
	return out
}

func copyLaravelSkeleton(dst string) error {
	if err := os.MkdirAll(dst, 0o755); err != nil {
		return err
	}
	entries, err := os.ReadDir(laravelBase)
	if err != nil {
		return err
	}
	for _, e := range entries {
		name := e.Name()
		srcPath := filepath.Join(laravelBase, name)
		dstPath := filepath.Join(dst, name)
		if name == "vendor" {
			if err := linkVendorWithLocalComposer(srcPath, dstPath); err != nil {
				return err
			}
			continue
		}
		if e.IsDir() {
			if err := copyDirOverlay(srcPath, dstPath); err != nil {
				return err
			}
		} else {
			if err := copyFile(srcPath, dstPath); err != nil {
				return err
			}
		}
	}
	for _, dir := range []string{
		"storage/framework/cache/data",
		"storage/framework/sessions",
		"storage/framework/views",
		"storage/logs",
		"bootstrap/cache",
	} {
		_ = os.MkdirAll(filepath.Join(dst, dir), 0o775)
	}
	return nil
}

// linkVendorWithLocalComposer creates a real vendor/ directory in workDir with copied
// composer/ & autoload.php so __DIR__ resolves $baseDir to workDir instead of /opt/laravel-base,
// while symlinking all heavy vendor packages read-only.
func linkVendorWithLocalComposer(srcVendor, dstVendor string) error {
	if err := os.MkdirAll(dstVendor, 0o755); err != nil {
		return err
	}
	entries, err := os.ReadDir(srcVendor)
	if err != nil {
		return err
	}
	for _, e := range entries {
		name := e.Name()
		s := filepath.Join(srcVendor, name)
		d := filepath.Join(dstVendor, name)
		if name == "autoload.php" {
			if err := copyFile(s, d); err != nil {
				return err
			}
			continue
		}
		if name == "composer" {
			if err := copyDirOverlay(s, d); err != nil {
				return err
			}
			continue
		}
		if name == "pestphp" {
			if err := linkPestWithLocalBin(s, d); err != nil {
				return err
			}
			continue
		}
		if err := os.Symlink(s, d); err != nil {
			return err
		}
	}
	return nil
}

func linkPestWithLocalBin(srcPestGroup, dstPestGroup string) error {
	if err := os.MkdirAll(dstPestGroup, 0o755); err != nil {
		return err
	}
	entries, err := os.ReadDir(srcPestGroup)
	if err != nil {
		return err
	}
	for _, e := range entries {
		s := filepath.Join(srcPestGroup, e.Name())
		d := filepath.Join(dstPestGroup, e.Name())
		if e.Name() != "pest" {
			if err := os.Symlink(s, d); err != nil {
				return err
			}
			continue
		}
		if err := os.MkdirAll(d, 0o755); err != nil {
			return err
		}
		pestEntries, err := os.ReadDir(s)
		if err != nil {
			return err
		}
		for _, pe := range pestEntries {
			ps := filepath.Join(s, pe.Name())
			pd := filepath.Join(d, pe.Name())
			if pe.Name() == "bin" {
				if err := copyDirOverlay(ps, pd); err != nil {
					return err
				}
				continue
			}
			if err := os.Symlink(ps, pd); err != nil {
				return err
			}
		}
	}
	return nil
}

func copyDirOverlay(src, dst string) error {
	info, err := os.Stat(src)
	if err != nil || !info.IsDir() {
		return nil
	}
	return filepath.WalkDir(src, func(p string, d os.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		rel, err := filepath.Rel(src, p)
		if err != nil {
			return err
		}
		target := filepath.Join(dst, rel)
		if d.IsDir() {
			return os.MkdirAll(target, 0o755)
		}
		return copyFile(p, target)
	})
}

func copyFile(src, dst string) error {
	_ = os.MkdirAll(filepath.Dir(dst), 0o755)
	in, err := os.Open(src)
	if err != nil {
		return err
	}
	defer in.Close()
	out, err := os.Create(dst)
	if err != nil {
		return err
	}
	defer out.Close()
	_, err = io.Copy(out, in)
	return err
}

func sanitizeID(id string) string {
	var b strings.Builder
	for _, c := range id {
		if (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || c == '-' || c == '_' {
			b.WriteRune(c)
		}
	}
	return b.String()
}

func truncate(s string, max int) string {
	if len(s) <= max {
		return s
	}
	return s[:max] + "\n... (output dipotong)"
}

func getEnv(k, fallback string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return fallback
}
