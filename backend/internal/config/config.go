package config

import (
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"os"
	"strconv"
)

type Config struct {
	Port                 string
	WebDistDir           string
	ContentDir           string
	CoreDBURL            string
	RedisURL             string
	SandboxMySQLHost     string
	SandboxMySQLPort     string
	SandboxMySQLUser     string
	SandboxMySQLPass     string
	AppEncryptionKey     []byte
	InternalAPISecret    string
	SecureCookie         bool
	AdminName            string
	AdminEmail           string
	AdminPassword        string
	InitialInviteCode    string
	InitialInviteLabel   string
	SQLWorkerConcurrency int
}

func Load() (*Config, error) {
	encHex := getEnv("APP_ENCRYPTION_KEY", "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef")
	encKey, err := hex.DecodeString(encHex)
	if err != nil || len(encKey) != 32 {
		return nil, fmt.Errorf("APP_ENCRYPTION_KEY must be 64 hex characters (32 bytes)")
	}

	internalSecret := os.Getenv("INTERNAL_API_SECRET")
	if internalSecret == "" {
		b := make([]byte, 24)
		_, _ = rand.Read(b)
		internalSecret = hex.EncodeToString(b)
	}

	concurrency, err := strconv.Atoi(getEnv("SQL_WORKER_CONCURRENCY", "4"))
	if err != nil || concurrency < 1 {
		concurrency = 4
	}
	if concurrency > 16 {
		concurrency = 16
	}

	return &Config{
		Port:                 getEnv("PORT", "8080"),
		WebDistDir:           getEnv("WEB_DIST_DIR", "/app/web"),
		ContentDir:           getEnv("CONTENT_DIR", "/app/content"),
		CoreDBURL:            getEnv("CORE_DB_URL", "postgres://webtech:webtechpass@localhost:5432/webtech_forge?sslmode=disable"),
		RedisURL:             getEnv("REDIS_URL", "redis://localhost:6379/0"),
		SandboxMySQLHost:     getEnv("SANDBOX_MYSQL_HOST", "127.0.0.1"),
		SandboxMySQLPort:     getEnv("SANDBOX_MYSQL_PORT", "3306"),
		SandboxMySQLUser:     getEnv("SANDBOX_MYSQL_ADMIN_USER", "root"),
		SandboxMySQLPass:     getEnv("SANDBOX_MYSQL_ADMIN_PASS", "mysqlrootpass"),
		AppEncryptionKey:     encKey,
		InternalAPISecret:    internalSecret,
		SecureCookie:         getEnv("APP_SECURE_COOKIE", "false") == "true",
		AdminName:            getEnv("ADMIN_NAME", "Pembimbing LKS"),
		AdminEmail:           getEnv("ADMIN_EMAIL", "mentor@webtech.local"),
		AdminPassword:        getEnv("ADMIN_PASSWORD", "ChangeMe123!"),
		InitialInviteCode:    getEnv("INITIAL_INVITE_CODE", "WEBTECH2026"),
		InitialInviteLabel:   getEnv("INITIAL_INVITE_LABEL", "Angkatan Perdana 2026"),
		SQLWorkerConcurrency: concurrency,
	}, nil
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
