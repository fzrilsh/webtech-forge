package db

import (
	"context"
	_ "embed"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"
)

//go:embed migrations/001_init.sql
var initMigrationSQL string

func MigrateAndSeed(ctx context.Context, pool *pgxpool.Pool, adminName, adminEmail, adminPassword, inviteCode, inviteLabel string) error {
	if _, err := pool.Exec(ctx, initMigrationSQL); err != nil {
		return fmt.Errorf("run init migration: %w", err)
	}

	adminEmail = strings.TrimSpace(strings.ToLower(adminEmail))
	if adminEmail != "" && adminPassword != "" {
		hash, err := bcrypt.GenerateFromPassword([]byte(adminPassword), 12)
		if err != nil {
			return fmt.Errorf("hash admin password: %w", err)
		}
		_, err = pool.Exec(ctx, `
			INSERT INTO users (name, email, password_hash, role)
			VALUES ($1, $2, $3, 'admin')
			ON CONFLICT (email) DO NOTHING
		`, adminName, adminEmail, string(hash))
		if err != nil {
			return fmt.Errorf("seed admin user: %w", err)
		}
	}

	inviteCode = strings.TrimSpace(strings.ToUpper(inviteCode))
	if inviteCode != "" {
		_, err := pool.Exec(ctx, `
			INSERT INTO invite_codes (code, label, max_uses, is_active)
			VALUES ($1, $2, 0, TRUE)
			ON CONFLICT (code) DO NOTHING
		`, inviteCode, inviteLabel)
		if err != nil {
			return fmt.Errorf("seed initial invite code: %w", err)
		}
	}

	return nil
}
