package evaluator

import "testing"

func TestFilterAllowedFiles(t *testing.T) {
	allowed := []string{"routes/api.php", "app/Http/Controllers/BookController.php"}

	okFiles, err := FilterAllowedFiles(map[string]string{
		"routes/api.php": "<?php // ok",
	}, allowed)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(okFiles) != 1 {
		t.Fatalf("expected 1 file, got %d", len(okFiles))
	}

	if _, err := FilterAllowedFiles(map[string]string{
		"../../etc/passwd": "evil",
	}, allowed); err == nil {
		t.Fatal("expected path traversal error, got nil")
	}

	if _, err := FilterAllowedFiles(map[string]string{
		".env": "SECRET=1",
	}, allowed); err == nil {
		t.Fatal("expected disallow error for .env, got nil")
	}
}
