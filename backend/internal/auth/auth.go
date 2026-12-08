package auth

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"net"
	"net/http"
	"net/mail"
	"strings"
	"time"

	"github.com/fzrilsh/webtech-forge/backend/internal/httputil"
	"github.com/fzrilsh/webtech-forge/backend/internal/models"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
	"golang.org/x/crypto/bcrypt"
)

const sessionCookieName = "wtf_session"
const sessionTTL = 7 * 24 * time.Hour

type contextKey string

const userContextKey contextKey = "auth_user"

type Service struct {
	db           *pgxpool.Pool
	rdb          *redis.Client
	secureCookie bool
}

func NewService(db *pgxpool.Pool, rdb *redis.Client, secureCookie bool) *Service {
	return &Service{
		db:           db,
		rdb:          rdb,
		secureCookie: secureCookie,
	}
}

func UserFromContext(ctx context.Context) (*models.User, bool) {
	u, ok := ctx.Value(userContextKey).(*models.User)
	return u, ok && u != nil
}

func ClientIP(r *http.Request) string {
	if cf := strings.TrimSpace(r.Header.Get("CF-Connecting-IP")); cf != "" {
		return cf
	}
	if xff := strings.TrimSpace(r.Header.Get("X-Forwarded-For")); xff != "" {
		parts := strings.Split(xff, ",")
		if len(parts) > 0 {
			return strings.TrimSpace(parts[0])
		}
	}
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err == nil && host != "" {
		return host
	}
	return r.RemoteAddr
}

func (s *Service) Middleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		cookie, err := r.Cookie(sessionCookieName)
		if err != nil || cookie.Value == "" {
			httputil.Error(w, http.StatusUnauthorized, "Silakan masuk terlebih dahulu untuk mengakses halaman ini.")
			return
		}

		user, err := s.resolveSession(r.Context(), cookie.Value)
		if err != nil {
			httputil.Error(w, http.StatusUnauthorized, "Sesi login Anda sudah berakhir. Silakan masuk kembali.")
			return
		}

		ctx := context.WithValue(r.Context(), userContextKey, user)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

func (s *Service) RequireRoles(roles ...string) func(http.Handler) http.Handler {
	allowed := make(map[string]bool, len(roles))
	for _, r := range roles {
		allowed[r] = true
	}
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			u, ok := UserFromContext(r.Context())
			if !ok || !allowed[u.Role] {
				httputil.Error(w, http.StatusForbidden, "Anda tidak memiliki izin untuk mengakses fitur ini.")
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}

type registerReq struct {
	Name       string `json:"name"`
	Email      string `json:"email"`
	Password   string `json:"password"`
	InviteCode string `json:"inviteCode"`
}

func (s *Service) HandleRegister(w http.ResponseWriter, r *http.Request) {
	var req registerReq
	if err := httputil.DecodeJSON(r, &req); err != nil {
		httputil.Error(w, http.StatusBadRequest, "Format data pendaftaran tidak valid.")
		return
	}

	req.Name = strings.TrimSpace(req.Name)
	req.Email = strings.TrimSpace(strings.ToLower(req.Email))
	req.InviteCode = strings.TrimSpace(strings.ToUpper(req.InviteCode))

	fields := map[string]string{}
	if len(req.Name) < 2 {
		fields["name"] = "Nama lengkap minimal 2 karakter."
	}
	if _, err := mail.ParseAddress(req.Email); err != nil {
		fields["email"] = "Masukkan alamat email yang valid."
	}
	if len(req.Password) < 8 {
		fields["password"] = "Kata sandi minimal 8 karakter."
	}
	if req.InviteCode == "" {
		fields["inviteCode"] = "Kode undangan wajib diisi."
	}
	if len(fields) > 0 {
		httputil.ValidationError(w, "Periksa kembali data pendaftaran Anda.", fields)
		return
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), 12)
	if err != nil {
		httputil.Error(w, http.StatusInternalServerError, "Gagal memproses kata sandi.")
		return
	}

	ctx := r.Context()
	tx, err := s.db.Begin(ctx)
	if err != nil {
		httputil.Error(w, http.StatusInternalServerError, "Gagal memulai transaksi pendaftaran.")
		return
	}
	defer func() { _ = tx.Rollback(ctx) }()

	// Validate & lock invite code row
	var inviteID string
	var maxUses, usedCount int
	var isActive bool
	var expiresAt *time.Time
	err = tx.QueryRow(ctx, `
		SELECT id, max_uses, used_count, is_active, expires_at
		FROM invite_codes
		WHERE code = $1
		FOR UPDATE
	`, req.InviteCode).Scan(&inviteID, &maxUses, &usedCount, &isActive, &expiresAt)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			httputil.ValidationError(w, "Kode undangan tidak ditemukan.", map[string]string{
				"inviteCode": "Kode undangan tidak dikenali. Minta kode yang benar dari pembimbing.",
			})
			return
		}
		httputil.Error(w, http.StatusInternalServerError, "Gagal memeriksa kode undangan.")
		return
	}

	if !isActive || (expiresAt != nil && expiresAt.Before(time.Now())) || (maxUses > 0 && usedCount >= maxUses) {
		httputil.ValidationError(w, "Kode undangan sudah tidak berlaku.", map[string]string{
			"inviteCode": "Kode undangan sudah dinonaktifkan, kedaluwarsa, atau kuotanya penuh.",
		})
		return
	}

	var existingID string
	err = tx.QueryRow(ctx, `SELECT id FROM users WHERE email = $1`, req.Email).Scan(&existingID)
	if err == nil {
		httputil.ValidationError(w, "Email sudah terdaftar.", map[string]string{
			"email": "Email ini sudah digunakan. Silakan masuk atau gunakan email lain.",
		})
		return
	} else if !errors.Is(err, pgx.ErrNoRows) {
		httputil.Error(w, http.StatusInternalServerError, "Gagal memeriksa ketersediaan email.")
		return
	}

	var user models.User
	err = tx.QueryRow(ctx, `
		INSERT INTO users (name, email, password_hash, role, is_active, invite_code_id)
		VALUES ($1, $2, $3, 'student', TRUE, $4)
		RETURNING id, name, email, role, is_active, created_at
	`, req.Name, req.Email, string(hash), inviteID).Scan(&user.ID, &user.Name, &user.Email, &user.Role, &user.IsActive, &user.CreatedAt)
	if err != nil {
		httputil.Error(w, http.StatusInternalServerError, "Gagal membuat akun baru.")
		return
	}

	if _, err := tx.Exec(ctx, `UPDATE invite_codes SET used_count = used_count + 1 WHERE id = $1`, inviteID); err != nil {
		httputil.Error(w, http.StatusInternalServerError, "Gagal memperbarui kuota kode undangan.")
		return
	}

	if err := tx.Commit(ctx); err != nil {
		httputil.Error(w, http.StatusInternalServerError, "Gagal menyimpan pendaftaran.")
		return
	}

	if err := s.issueSession(ctx, w, r, user.ID); err != nil {
		httputil.Error(w, http.StatusInternalServerError, "Akun dibuat, namun gagal membuat sesi login.")
		return
	}

	httputil.JSON(w, http.StatusCreated, map[string]any{
		"user": user,
	})
}

type loginReq struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

func (s *Service) HandleLogin(w http.ResponseWriter, r *http.Request) {
	var req loginReq
	if err := httputil.DecodeJSON(r, &req); err != nil {
		httputil.Error(w, http.StatusBadRequest, "Format data login tidak valid.")
		return
	}

	req.Email = strings.TrimSpace(strings.ToLower(req.Email))
	if req.Email == "" || req.Password == "" {
		httputil.ValidationError(w, "Email dan kata sandi wajib diisi.", map[string]string{
			"email":    "Masukkan email Anda.",
			"password": "Masukkan kata sandi Anda.",
		})
		return
	}

	var user models.User
	var passHash string
	err := s.db.QueryRow(r.Context(), `
		SELECT id, name, email, role, is_active, password_hash, created_at
		FROM users
		WHERE email = $1
	`, req.Email).Scan(&user.ID, &user.Name, &user.Email, &user.Role, &user.IsActive, &passHash, &user.CreatedAt)
	if err != nil {
		httputil.Error(w, http.StatusUnauthorized, "Email atau kata sandi belum tepat.")
		return
	}

	if err := bcrypt.CompareHashAndPassword([]byte(passHash), []byte(req.Password)); err != nil {
		httputil.Error(w, http.StatusUnauthorized, "Email atau kata sandi belum tepat.")
		return
	}

	if !user.IsActive {
		httputil.Error(w, http.StatusForbidden, "Akun Anda sedang dinonaktifkan. Hubungi pembimbing.")
		return
	}

	if err := s.issueSession(r.Context(), w, r, user.ID); err != nil {
		httputil.Error(w, http.StatusInternalServerError, "Gagal memulai sesi login.")
		return
	}

	httputil.JSON(w, http.StatusOK, map[string]any{
		"user": user,
	})
}

func (s *Service) HandleLogout(w http.ResponseWriter, r *http.Request) {
	if cookie, err := r.Cookie(sessionCookieName); err == nil && cookie.Value != "" {
		hash := hashToken(cookie.Value)
		_, _ = s.db.Exec(r.Context(), `DELETE FROM sessions WHERE token_hash = $1`, hash)
		_ = s.rdb.Del(r.Context(), "session:"+hash).Err()
	}

	http.SetCookie(w, &http.Cookie{
		Name:     sessionCookieName,
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
		Secure:   s.isHTTPS(r),
	})

	httputil.JSON(w, http.StatusOK, map[string]any{"ok": true})
}

func (s *Service) HandleMe(w http.ResponseWriter, r *http.Request) {
	user, ok := UserFromContext(r.Context())
	if !ok {
		httputil.Error(w, http.StatusUnauthorized, "Sesi tidak ditemukan.")
		return
	}
	httputil.JSON(w, http.StatusOK, map[string]any{"user": user})
}

func (s *Service) issueSession(ctx context.Context, w http.ResponseWriter, r *http.Request, userID string) error {
	rawBytes := make([]byte, 32)
	if _, err := rand.Read(rawBytes); err != nil {
		return err
	}
	rawToken := hex.EncodeToString(rawBytes)
	tokenHash := hashToken(rawToken)
	expiresAt := time.Now().Add(sessionTTL)

	_, err := s.db.Exec(ctx, `
		INSERT INTO sessions (user_id, token_hash, expires_at)
		VALUES ($1, $2, $3)
	`, userID, tokenHash, expiresAt)
	if err != nil {
		return err
	}

	_ = s.rdb.Set(ctx, "session:"+tokenHash, userID, 15*time.Minute).Err()

	http.SetCookie(w, &http.Cookie{
		Name:     sessionCookieName,
		Value:    rawToken,
		Path:     "/",
		Expires:  expiresAt,
		MaxAge:   int(sessionTTL.Seconds()),
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
		Secure:   s.isHTTPS(r),
	})
	return nil
}

func (s *Service) resolveSession(ctx context.Context, rawToken string) (*models.User, error) {
	tokenHash := hashToken(rawToken)
	var user models.User

	err := s.db.QueryRow(ctx, `
		SELECT u.id, u.name, u.email, u.role, u.is_active, u.created_at
		FROM sessions s
		JOIN users u ON u.id = s.user_id
		WHERE s.token_hash = $1 AND s.expires_at > NOW() AND u.is_active = TRUE
	`, tokenHash).Scan(&user.ID, &user.Name, &user.Email, &user.Role, &user.IsActive, &user.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &user, nil
}

func (s *Service) isHTTPS(r *http.Request) bool {
	if s.secureCookie {
		return true
	}
	return strings.EqualFold(r.Header.Get("X-Forwarded-Proto"), "https")
}

func hashToken(raw string) string {
	sum := sha256.Sum256([]byte(raw))
	return hex.EncodeToString(sum[:])
}
