package crypto

import (
	"encoding/hex"
	"testing"
)

func TestEncryptDecryptAESGCM(t *testing.T) {
	key, _ := hex.DecodeString("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef")
	secret := "my-super-secret-sandbox-password-123"

	enc, err := EncryptAESGCM(key, secret)
	if err != nil {
		t.Fatalf("encrypt failed: %v", err)
	}
	if enc == secret {
		t.Fatal("ciphertext must differ from plaintext")
	}
	dec, err := DecryptAESGCM(key, enc)
	if err != nil {
		t.Fatalf("decrypt failed: %v", err)
	}
	if dec != secret {
		t.Fatalf("expected %q, got %q", secret, dec)
	}
}
