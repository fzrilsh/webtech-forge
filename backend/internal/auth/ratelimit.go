package auth

import (
	"fmt"
	"net/http"
	"time"

	"github.com/fzrilsh/webtech-forge/backend/internal/httputil"
	"github.com/redis/go-redis/v9"
)

func RateLimitByIP(rdb *redis.Client, prefix string, limit int, window time.Duration) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			ip := ClientIP(r)
			key := fmt.Sprintf("rl:%s:%s", prefix, ip)
			count, err := rdb.Incr(r.Context(), key).Result()
			if err == nil {
				if count == 1 {
					_ = rdb.Expire(r.Context(), key, window).Err()
				}
				if int(count) > limit {
					httputil.Error(w, http.StatusTooManyRequests, "Terlalu banyak percobaan dalam waktu singkat. Tunggu sebentar lalu coba lagi.")
					return
				}
			}
			next.ServeHTTP(w, r)
		})
	}
}

func RateLimitByUser(rdb *redis.Client, prefix string, limit int, window time.Duration) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			u, ok := UserFromContext(r.Context())
			if !ok {
				next.ServeHTTP(w, r)
				return
			}
			key := fmt.Sprintf("rl:%s:%s", prefix, u.ID)
			count, err := rdb.Incr(r.Context(), key).Result()
			if err == nil {
				if count == 1 {
					_ = rdb.Expire(r.Context(), key, window).Err()
				}
				if int(count) > limit {
					httputil.Error(w, http.StatusTooManyRequests, "Batas pengiriman kode sementara tercapai. Tunggu beberapa detik sebelum mencoba lagi.")
					return
				}
			}
			next.ServeHTTP(w, r)
		})
	}
}
