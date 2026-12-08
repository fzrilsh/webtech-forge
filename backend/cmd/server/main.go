package main

import (
	"context"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"strings"
	"syscall"
	"time"

	"github.com/fzrilsh/webtech-forge/backend/internal/analytics"
	"github.com/fzrilsh/webtech-forge/backend/internal/auth"
	"github.com/fzrilsh/webtech-forge/backend/internal/config"
	"github.com/fzrilsh/webtech-forge/backend/internal/courses"
	"github.com/fzrilsh/webtech-forge/backend/internal/db"
	"github.com/fzrilsh/webtech-forge/backend/internal/evaluator"
	"github.com/fzrilsh/webtech-forge/backend/internal/httputil"
	"github.com/fzrilsh/webtech-forge/backend/internal/sandbox"
	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo}))

	cfg, err := config.Load()
	if err != nil {
		logger.Error("load config failed", "err", err)
		os.Exit(1)
	}

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	pgPool, err := connectPostgresWithRetry(ctx, cfg.CoreDBURL, logger)
	if err != nil {
		logger.Error("connect postgres failed", "err", err)
		os.Exit(1)
	}
	defer pgPool.Close()

	if err := db.MigrateAndSeed(ctx, pgPool, cfg.AdminName, cfg.AdminEmail, cfg.AdminPassword, cfg.InitialInviteCode, cfg.InitialInviteLabel); err != nil {
		logger.Error("migrate and seed failed", "err", err)
		os.Exit(1)
	}

	synced, err := courses.SyncFromDirectory(ctx, pgPool, cfg.ContentDir)
	if err != nil {
		logger.Error("initial course sync failed", "err", err)
		os.Exit(1)
	}
	logger.Info("course sync completed", "challenges", synced)

	redisOpts, err := redis.ParseURL(cfg.RedisURL)
	if err != nil {
		logger.Error("parse redis url failed", "err", err)
		os.Exit(1)
	}
	rdb := redis.NewClient(redisOpts)
	if err := rdb.Ping(ctx).Err(); err != nil {
		logger.Error("connect redis failed", "err", err)
		os.Exit(1)
	}
	defer rdb.Close()

	sqlGrader, err := connectMySQLGraderWithRetry(ctx, cfg, logger)
	if err != nil {
		logger.Error("connect sandbox mysql failed", "err", err)
		os.Exit(1)
	}
	defer sqlGrader.Close()

	authSvc := auth.NewService(pgPool, rdb, cfg.SecureCookie)
	courseHandler := courses.NewHandler(pgPool, cfg.ContentDir)
	httpGrader := evaluator.NewHTTPGrader(pgPool, rdb, cfg.ContentDir)
	orchestrator := evaluator.NewOrchestrator(pgPool, rdb, sqlGrader, httpGrader, logger)
	orchestrator.StartResultConsumer(ctx)

	pmaProvider := sandbox.NewMySQLPMAProvider(
		pgPool,
		sqlGrader.AdminDB(),
		rdb,
		cfg.SandboxMySQLHost,
		cfg.SandboxMySQLPort,
		cfg.AppEncryptionKey,
		cfg.InternalAPISecret,
	)
	analyticsHandler := analytics.NewHandler(pgPool, pmaProvider)

	r := chi.NewRouter()
	r.Use(middleware.RequestID)
	r.Use(middleware.RealIP)
	r.Use(middleware.Recoverer)

	r.Get("/healthz", func(w http.ResponseWriter, r *http.Request) {
		httputil.JSON(w, http.StatusOK, map[string]any{"status": "ok"})
	})
	r.Get("/readyz", func(w http.ResponseWriter, r *http.Request) {
		if err := pgPool.Ping(r.Context()); err != nil {
			httputil.Error(w, http.StatusServiceUnavailable, "postgres not ready")
			return
		}
		if err := rdb.Ping(r.Context()).Err(); err != nil {
			httputil.Error(w, http.StatusServiceUnavailable, "redis not ready")
			return
		}
		if err := sqlGrader.AdminDB().PingContext(r.Context()); err != nil {
			httputil.Error(w, http.StatusServiceUnavailable, "mysql not ready")
			return
		}
		httputil.JSON(w, http.StatusOK, map[string]any{"status": "ready"})
	})

	// Internal phpMyAdmin signon exchange
	r.Post("/internal/pma/exchange", pmaProvider.HandleInternalExchange)

	r.Route("/api", func(api chi.Router) {
		// Public auth endpoints with IP rate limiting
		api.Group(func(pub chi.Router) {
			pub.Use(auth.RateLimitByIP(rdb, "auth", 20, time.Minute))
			pub.Post("/auth/register", authSvc.HandleRegister)
			pub.Post("/auth/login", authSvc.HandleLogin)
		})
		api.Post("/auth/logout", authSvc.HandleLogout)

		// Authenticated routes
		api.Group(func(priv chi.Router) {
			priv.Use(authSvc.Middleware)

			priv.Get("/auth/me", authSvc.HandleMe)

			priv.Get("/courses", courseHandler.HandleListCourses)
			priv.Get("/courses/{slug}", courseHandler.HandleGetCourse)
			priv.Get("/challenges/{id}", courseHandler.HandleGetChallenge)
			priv.Put("/challenges/{id}/draft", courseHandler.HandleSaveDraft)
			priv.Get("/challenges/{id}/submissions", orchestrator.HandleListChallengeSubmissions)

			priv.Group(func(exec chi.Router) {
				exec.Use(auth.RateLimitByUser(rdb, "exec", 25, time.Minute))
				exec.Post("/challenges/{id}/run", orchestrator.HandleRun)
				exec.Post("/challenges/{id}/submit", orchestrator.HandleSubmit)
			})

			priv.Get("/submissions/{id}", orchestrator.HandleGetSubmission)
			priv.Get("/submissions/{id}/stream", orchestrator.HandleStreamSubmission)

			// Stateful HTTP Playground Mock API
			priv.Post("/mock/{challengeId}/reset", httpGrader.HandleResetMock)
			priv.HandleFunc("/mock/{challengeId}/*", httpGrader.HandleMockProxy)

			// Integrated Task Companion Sandbox (mysql_phpmyadmin)
			priv.Get("/sandboxes/mysql_phpmyadmin", pmaProvider.HandleGet)
			priv.Post("/sandboxes/mysql_phpmyadmin", pmaProvider.HandleCreate)
			priv.Delete("/sandboxes/mysql_phpmyadmin", pmaProvider.HandleDelete)
			priv.Post("/sandboxes/mysql_phpmyadmin/session", pmaProvider.HandleSession)

			// User Learning Analytics
			priv.Get("/analytics/me", analyticsHandler.HandleMyAnalytics)

			// Mentor / Admin routes
			priv.Group(func(mentor chi.Router) {
				mentor.Use(authSvc.RequireRoles("mentor", "admin"))
				mentor.Get("/mentor/analytics", analyticsHandler.HandleMentorAnalytics)
				mentor.Get("/admin/students/{id}", analyticsHandler.HandleGetStudentDetail)
				mentor.Patch("/admin/students/{id}", analyticsHandler.HandleToggleStudentStatus)
				mentor.Delete("/admin/students/{id}", analyticsHandler.HandleDeleteStudent)
				mentor.Get("/admin/invite-codes", analyticsHandler.HandleListInviteCodes)
				mentor.Post("/admin/invite-codes", analyticsHandler.HandleCreateInviteCode)
				mentor.Patch("/admin/invite-codes/{id}", analyticsHandler.HandleToggleInviteCode)
			})

			priv.Group(func(admin chi.Router) {
				admin.Use(authSvc.RequireRoles("admin"))
				admin.Post("/admin/courses/sync", courseHandler.HandleSyncCourses)
			})
		})
	})

	// Serve React SPA static build with history fallback
	r.NotFound(spaHandler(cfg.WebDistDir))

	srv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           r,
		ReadHeaderTimeout: 10 * time.Second,
	}

	go func() {
		logger.Info("core-api server listening", "port", cfg.Port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			logger.Error("http server error", "err", err)
			os.Exit(1)
		}
	}()

	<-ctx.Done()
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	_ = srv.Shutdown(shutdownCtx)
	logger.Info("core-api server stopped")
}

func spaHandler(distDir string) http.HandlerFunc {
	fileServer := http.FileServer(http.Dir(distDir))
	return func(w http.ResponseWriter, r *http.Request) {
		if strings.HasPrefix(r.URL.Path, "/api/") || strings.HasPrefix(r.URL.Path, "/internal/") {
			httputil.Error(w, http.StatusNotFound, "Endpoint tidak ditemukan.")
			return
		}
		cleanPath := filepath.Clean(strings.TrimPrefix(r.URL.Path, "/"))
		if cleanPath == "." {
			cleanPath = "index.html"
		}
		fullPath := filepath.Join(distDir, cleanPath)
		if info, err := os.Stat(fullPath); err == nil && !info.IsDir() {
			fileServer.ServeHTTP(w, r)
			return
		}
		indexPath := filepath.Join(distDir, "index.html")
		if _, err := os.Stat(indexPath); err != nil {
			http.Error(w, "Frontend bundle not found", http.StatusNotFound)
			return
		}
		http.ServeFile(w, r, indexPath)
	}
}

func connectPostgresWithRetry(ctx context.Context, dsn string, logger *slog.Logger) (*pgxpool.Pool, error) {
	var lastErr error
	for i := 0; i < 20; i++ {
		pool, err := pgxpool.New(ctx, dsn)
		if err == nil {
			if pingErr := pool.Ping(ctx); pingErr == nil {
				return pool, nil
			} else {
				lastErr = pingErr
				pool.Close()
			}
		} else {
			lastErr = err
		}
		logger.Info("waiting for postgres...", "attempt", i+1)
		select {
		case <-ctx.Done():
			return nil, ctx.Err()
		case <-time.After(2 * time.Second):
		}
	}
	return nil, lastErr
}

func connectMySQLGraderWithRetry(ctx context.Context, cfg *config.Config, logger *slog.Logger) (*evaluator.SQLGrader, error) {
	var lastErr error
	for i := 0; i < 30; i++ {
		grader, err := evaluator.NewSQLGrader(
			ctx,
			cfg.SandboxMySQLHost,
			cfg.SandboxMySQLPort,
			cfg.SandboxMySQLUser,
			cfg.SandboxMySQLPass,
			cfg.ContentDir,
			cfg.SQLWorkerConcurrency,
		)
		if err == nil {
			return grader, nil
		}
		lastErr = err
		logger.Info("waiting for sandbox-mysql...", "attempt", i+1)
		select {
		case <-ctx.Done():
			return nil, ctx.Err()
		case <-time.After(2 * time.Second):
		}
	}
	return nil, lastErr
}
