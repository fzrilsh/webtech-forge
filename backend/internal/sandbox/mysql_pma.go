package sandbox

import (
	"context"
	"crypto/rand"
	"crypto/subtle"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/fzrilsh/webtech-forge/backend/internal/auth"
	"github.com/fzrilsh/webtech-forge/backend/internal/crypto"
	"github.com/fzrilsh/webtech-forge/backend/internal/httputil"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
)

const (
	ProviderMySQLPMA      = "mysql_phpmyadmin"
	MaxSandboxQuotaBytes  = 25 * 1024 * 1024
	signonTokenTTL        = 60 * time.Second
)

type SandboxProvider interface {
	ProviderType() string
	Provision(ctx context.Context, userID string) (*SandboxInstance, error)
	GenerateAccessSession(ctx context.Context, userID string) (string, error)
	GetStatus(ctx context.Context, userID string) (*SandboxInstance, error)
	Destroy(ctx context.Context, userID string) error
}

type SandboxInstance struct {
	ID            string    `json:"id"`
	ProviderType  string    `json:"providerType"`
	DatabaseName  string    `json:"databaseName"`
	Status        string    `json:"status"`
	SizeBytes     int64     `json:"sizeBytes"`
	QuotaBytes    int64     `json:"quotaBytes"`
	TableCount    int       `json:"tableCount"`
	CreatedAt     time.Time `json:"createdAt"`
	LastAccessed  time.Time `json:"lastAccessedAt"`
}

type MySQLPMAProvider struct {
	pg             *pgxpool.Pool
	mysqlAdmin     *sql.DB
	rdb            *redis.Client
	mysqlHost      string
	mysqlPort      string
	encryptionKey  []byte
	internalSecret string
}

func NewMySQLPMAProvider(
	pg *pgxpool.Pool,
	mysqlAdmin *sql.DB,
	rdb *redis.Client,
	mysqlHost, mysqlPort string,
	encryptionKey []byte,
	internalSecret string,
) *MySQLPMAProvider {
	return &MySQLPMAProvider{
		pg:             pg,
		mysqlAdmin:     mysqlAdmin,
		rdb:            rdb,
		mysqlHost:      mysqlHost,
		mysqlPort:      mysqlPort,
		encryptionKey:  encryptionKey,
		internalSecret: internalSecret,
	}
}

func (p *MySQLPMAProvider) ProviderType() string {
	return ProviderMySQLPMA
}

func (p *MySQLPMAProvider) GetStatus(ctx context.Context, userID string) (*SandboxInstance, error) {
	var inst SandboxInstance
	err := p.pg.QueryRow(ctx, `
		SELECT id, provider_type, resource_identifier, status, size_bytes, created_at, last_accessed_at
		FROM user_sandboxes
		WHERE user_id = $1 AND provider_type = $2 AND status = 'active'
	`, userID, ProviderMySQLPMA).Scan(
		&inst.ID, &inst.ProviderType, &inst.DatabaseName, &inst.Status,
		&inst.SizeBytes, &inst.CreatedAt, &inst.LastAccessed,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, nil
		}
		return nil, err
	}
	inst.QuotaBytes = MaxSandboxQuotaBytes

	// Refresh live size & table count from MySQL INFORMATION_SCHEMA
	var sizeBytes sql.NullInt64
	var tableCount sql.NullInt64
	_ = p.mysqlAdmin.QueryRowContext(ctx, `
		SELECT COALESCE(SUM(data_length + index_length), 0), COUNT(*)
		FROM INFORMATION_SCHEMA.TABLES
		WHERE TABLE_SCHEMA = ?
	`, inst.DatabaseName).Scan(&sizeBytes, &tableCount)

	if sizeBytes.Valid {
		inst.SizeBytes = sizeBytes.Int64
		_, _ = p.pg.Exec(ctx, `UPDATE user_sandboxes SET size_bytes = $2 WHERE id = $1`, inst.ID, inst.SizeBytes)
	}
	if tableCount.Valid {
		inst.TableCount = int(tableCount.Int64)
	}
	return &inst, nil
}

func (p *MySQLPMAProvider) Provision(ctx context.Context, userID string) (*SandboxInstance, error) {
	existing, err := p.GetStatus(ctx, userID)
	if err != nil {
		return nil, err
	}
	if existing != nil {
		return nil, errSandboxConflict
	}

	shortUser := strings.ReplaceAll(userID, "-", "")
	if len(shortUser) > 12 {
		shortUser = shortUser[:12]
	}
	suffix := randomHex(3)
	dbName := fmt.Sprintf("sb_u%s_%s", shortUser, suffix)
	dbUser := fmt.Sprintf("sbu_%s_%s", shortUser[:8], suffix)
	dbPass := randomHex(18)

	encPass, err := crypto.EncryptAESGCM(p.encryptionKey, dbPass)
	if err != nil {
		return nil, err
	}

	stmts := []string{
		fmt.Sprintf("CREATE DATABASE `%s` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci", dbName),
		fmt.Sprintf("CREATE USER '%s'@'%%' IDENTIFIED BY '%s'", dbUser, dbPass),
		fmt.Sprintf("GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, DROP, ALTER, INDEX, REFERENCES, CREATE VIEW, SHOW VIEW, TRIGGER, CREATE ROUTINE, ALTER ROUTINE, EXECUTE ON `%s`.* TO '%s'@'%%'", dbName, dbUser),
		"FLUSH PRIVILEGES",
	}
	for _, s := range stmts {
		if _, err := p.mysqlAdmin.ExecContext(ctx, s); err != nil {
			_, _ = p.mysqlAdmin.ExecContext(ctx, fmt.Sprintf("DROP DATABASE IF EXISTS `%s`", dbName))
			_, _ = p.mysqlAdmin.ExecContext(ctx, fmt.Sprintf("DROP USER IF EXISTS '%s'@'%%'", dbUser))
			return nil, fmt.Errorf("provision mysql sandbox: %w", err)
		}
	}

	var inst SandboxInstance
	err = p.pg.QueryRow(ctx, `
		INSERT INTO user_sandboxes (user_id, provider_type, resource_identifier, db_username, credentials_encrypted, status)
		VALUES ($1, $2, $3, $4, $5, 'active')
		RETURNING id, provider_type, resource_identifier, status, size_bytes, created_at, last_accessed_at
	`, userID, ProviderMySQLPMA, dbName, dbUser, encPass).Scan(
		&inst.ID, &inst.ProviderType, &inst.DatabaseName, &inst.Status,
		&inst.SizeBytes, &inst.CreatedAt, &inst.LastAccessed,
	)
	if err != nil {
		_, _ = p.mysqlAdmin.ExecContext(ctx, fmt.Sprintf("DROP DATABASE IF EXISTS `%s`", dbName))
		_, _ = p.mysqlAdmin.ExecContext(ctx, fmt.Sprintf("DROP USER IF EXISTS '%s'@'%%'", dbUser))
		return nil, errSandboxConflict
	}
	inst.QuotaBytes = MaxSandboxQuotaBytes
	return &inst, nil
}

func (p *MySQLPMAProvider) GenerateAccessSession(ctx context.Context, userID string) (string, error) {
	var dbName, dbUser, encPass string
	err := p.pg.QueryRow(ctx, `
		SELECT resource_identifier, db_username, credentials_encrypted
		FROM user_sandboxes
		WHERE user_id = $1 AND provider_type = $2 AND status = 'active'
	`, userID, ProviderMySQLPMA).Scan(&dbName, &dbUser, &encPass)
	if err != nil {
		return "", err
	}

	plainPass, err := crypto.DecryptAESGCM(p.encryptionKey, encPass)
	if err != nil {
		return "", err
	}

	token := randomHex(24)
	payloadBytes, _ := json.Marshal(map[string]string{
		"host":     p.mysqlHost,
		"port":     p.mysqlPort,
		"user":     dbUser,
		"password": plainPass,
		"database": dbName,
	})

	if err := p.rdb.Set(ctx, "pma:signon:"+token, string(payloadBytes), signonTokenTTL).Err(); err != nil {
		return "", err
	}
	_, _ = p.pg.Exec(ctx, `
		UPDATE user_sandboxes SET last_accessed_at = NOW()
		WHERE user_id = $1 AND provider_type = $2 AND status = 'active'
	`, userID, ProviderMySQLPMA)
	return token, nil
}

func (p *MySQLPMAProvider) Destroy(ctx context.Context, userID string) error {
	var id, dbName, dbUser string
	err := p.pg.QueryRow(ctx, `
		SELECT id, resource_identifier, db_username
		FROM user_sandboxes
		WHERE user_id = $1 AND provider_type = $2 AND status = 'active'
	`, userID, ProviderMySQLPMA).Scan(&id, &dbName, &dbUser)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil
		}
		return err
	}

	_, _ = p.mysqlAdmin.ExecContext(ctx, fmt.Sprintf("DROP DATABASE IF EXISTS `%s`", dbName))
	_, _ = p.mysqlAdmin.ExecContext(ctx, fmt.Sprintf("DROP USER IF EXISTS '%s'@'%%'", dbUser))
	_, _ = p.mysqlAdmin.ExecContext(ctx, "FLUSH PRIVILEGES")

	_, err = p.pg.Exec(ctx, `UPDATE user_sandboxes SET status = 'deleted' WHERE id = $1`, id)
	return err
}

var errSandboxConflict = errors.New("sandbox already active")

func (p *MySQLPMAProvider) HandleGet(w http.ResponseWriter, r *http.Request) {
	user, _ := auth.UserFromContext(r.Context())
	inst, err := p.GetStatus(r.Context(), user.ID)
	if err != nil {
		httputil.Error(w, http.StatusInternalServerError, "Gagal memeriksa status pengelola database.")
		return
	}
	httputil.JSON(w, http.StatusOK, map[string]any{
		"sandbox": inst,
	})
}

func (p *MySQLPMAProvider) HandleCreate(w http.ResponseWriter, r *http.Request) {
	user, _ := auth.UserFromContext(r.Context())
	inst, err := p.Provision(r.Context(), user.ID)
	if err != nil {
		if errors.Is(err, errSandboxConflict) {
			httputil.Error(w, http.StatusConflict, "Anda sudah memiliki 1 database latihan aktif. Hapus database lama terlebih dahulu sebelum membuat yang baru.")
			return
		}
		httputil.Error(w, http.StatusInternalServerError, "Gagal membuat database latihan baru.")
		return
	}
	httputil.JSON(w, http.StatusCreated, map[string]any{"sandbox": inst})
}

func (p *MySQLPMAProvider) HandleDelete(w http.ResponseWriter, r *http.Request) {
	user, _ := auth.UserFromContext(r.Context())
	if err := p.Destroy(r.Context(), user.ID); err != nil {
		httputil.Error(w, http.StatusInternalServerError, "Gagal menghapus database latihan.")
		return
	}
	httputil.JSON(w, http.StatusOK, map[string]any{"deleted": true})
}

func (p *MySQLPMAProvider) HandleSession(w http.ResponseWriter, r *http.Request) {
	user, _ := auth.UserFromContext(r.Context())
	token, err := p.GenerateAccessSession(r.Context(), user.ID)
	if err != nil {
		httputil.Error(w, http.StatusNotFound, "Belum ada database aktif. Buat database terlebih dahulu.")
		return
	}
	httputil.JSON(w, http.StatusOK, map[string]any{
		"token":     token,
		"signonUrl": "/pma/signon.php",
	})
}

type pmaExchangeReq struct {
	Token string `json:"token"`
}

func (p *MySQLPMAProvider) HandleInternalExchange(w http.ResponseWriter, r *http.Request) {
	providedSecret := r.Header.Get("X-Internal-Secret")
	if subtle.ConstantTimeCompare([]byte(providedSecret), []byte(p.internalSecret)) != 1 {
		httputil.Error(w, http.StatusForbidden, "Forbidden")
		return
	}

	var req pmaExchangeReq
	if err := httputil.DecodeJSON(r, &req); err != nil || req.Token == "" {
		httputil.Error(w, http.StatusBadRequest, "Token tidak valid")
		return
	}

	// Single-use atomic GETDEL
	raw, err := p.rdb.GetDel(r.Context(), "pma:signon:"+req.Token).Result()
	if err != nil {
		httputil.Error(w, http.StatusForbidden, "Token kedaluwarsa atau sudah digunakan")
		return
	}

	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write([]byte(raw))
}

func randomHex(n int) string {
	b := make([]byte, n)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}
