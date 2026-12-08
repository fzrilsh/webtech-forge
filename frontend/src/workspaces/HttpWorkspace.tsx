import { useEffect, useState } from 'react';
import { Send, RotateCcw, KeyRound, CheckCircle2 } from 'lucide-react';
import { CodeEditor } from '../components/editor/CodeEditor';
import { useAuth } from '../lib/authContext';
import type { ChallengeDetail } from '../types/api';

interface HttpWorkspaceProps {
  challenge: ChallengeDetail;
  theme: 'dark' | 'light';
  submitting: boolean;
  onSubmit: () => void;
}

interface MockResponse {
  status: number;
  durationMs: number;
  body: unknown;
}

export function HttpWorkspace({ challenge, theme, submitting, onSubmit }: HttpWorkspaceProps) {
  const { user } = useAuth();
  const preset = challenge.publicConfig?.httpPreset;
  const draftKey = `wtf_http_draft_${user?.id || 'guest'}_${challenge.id}`;

  const readSavedDraft = () => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<{
          method: string;
          path: string;
          authHeader: string;
          savedToken: string;
          body: string;
        }>;
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // ignore
    }
    return null;
  };

  const initialDraft = readSavedDraft();
  const [method, setMethod] = useState(initialDraft?.method ?? preset?.defaultMethod ?? 'GET');
  const [path, setPath] = useState(initialDraft?.path ?? preset?.defaultPath ?? '/books');
  const [authHeader, setAuthHeader] = useState(initialDraft?.authHeader ?? '');
  const [savedToken, setSavedToken] = useState(initialDraft?.savedToken ?? '');
  const [body, setBody] = useState(initialDraft?.body ?? preset?.defaultBody ?? '{}');
  const [sending, setSending] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [response, setResponse] = useState<MockResponse | null>(null);
  const [history, setHistory] = useState<Array<{ method: string; path: string; status: number }>>([]);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(
        draftKey,
        JSON.stringify({ method, path, authHeader, savedToken, body })
      );
    } catch {
      // ignore
    }
  }, [draftKey, method, path, authHeader, savedToken, body]);

  const handleSendRequest = async () => {
    setSending(true);
    setErrorMsg('');
    const started = performance.now();
    try {
      const normalizedPath = path.startsWith('/') ? path : `/${path}`;
      const resolvedAuth = authHeader.replace(/\{\{token\}\}/g, savedToken);
      const headers: Record<string, string> = {};
      if (resolvedAuth.trim()) {
        headers['Authorization'] = resolvedAuth.trim();
      }
      if (method !== 'GET' && method !== 'DELETE') {
        headers['Content-Type'] = 'application/json';
      }

      const res = await fetch(`/api/mock/${challenge.id}${normalizedPath}`, {
        method,
        credentials: 'include',
        headers,
        body: method !== 'GET' && method !== 'DELETE' ? body : undefined,
      });

      const parsed = await res.json().catch(() => null);
      const durationMs = Math.round(performance.now() - started);
      setResponse({ status: res.status, durationMs, body: parsed });
      setHistory((prev) => [{ method, path: normalizedPath, status: res.status }, ...prev.slice(0, 9)]);
    } catch {
      setErrorMsg('Gagal mengirim permintaan ke server simulasi.');
    } finally {
      setSending(false);
    }
  };

  const handleResetState = async () => {
    setResetting(true);
    try {
      await fetch(`/api/mock/${challenge.id}/reset`, {
        method: 'POST',
        credentials: 'include',
      });
      setResponse(null);
      setHistory([]);
      setSavedToken('');
      setAuthHeader('');
      setMethod(preset?.defaultMethod || 'GET');
      setPath(preset?.defaultPath || '/books');
      setBody(preset?.defaultBody || '{}');
      try {
        localStorage.removeItem(draftKey);
      } catch {
        // ignore
      }
    } finally {
      setResetting(false);
    }
  };

  const detectedToken =
    (response?.body as { data?: { token?: string } } | null)?.data?.token || '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Top Action Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 14px',
          backgroundColor: 'var(--bg-panel)',
          borderBottom: '1px solid var(--border-subtle)',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>Contoh endpoint:</span>
          {(preset?.suggestedEndpoints || []).map((ep) => {
            const [m, p] = ep.split(' ');
            return (
              <button
                key={ep}
                type="button"
                className="btn btn-secondary"
                style={{ padding: '4px 9px', fontSize: 12, fontFamily: 'var(--font-mono)' }}
                onClick={() => {
                  if (m) setMethod(m);
                  if (p) setPath(p);
                }}
              >
                {ep}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={resetting}
            onClick={() => void handleResetState()}
            style={{ padding: '6px 10px', fontSize: 12.5 }}
          >
            <RotateCcw size={14} />
            <span>Reset Server Simulasi</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={submitting}
            onClick={onSubmit}
            style={{ padding: '6px 14px', fontSize: 13 }}
          >
            <CheckCircle2 size={14} />
            <span>{submitting ? 'Memeriksa...' : 'Periksa Jawaban'}</span>
          </button>
        </div>
      </div>

      {/* Request URL Bar */}
      <div className="http-url-bar">
        <select
          aria-label="HTTP Method"
          className="field-input"
          value={method}
          onChange={(e) => setMethod(e.target.value)}
          style={{ width: 105, flexShrink: 0, fontFamily: 'var(--font-mono)', fontWeight: 600 }}
        >
          <option value="GET">GET</option>
          <option value="POST">POST</option>
          <option value="PUT">PUT</option>
          <option value="DELETE">DELETE</option>
        </select>

        <input
          type="text"
          aria-label="Path Endpoint"
          className="field-input"
          value={path}
          onChange={(e) => setPath(e.target.value)}
          placeholder="/books"
          style={{ flex: '1 1 160px', minWidth: 160, fontFamily: 'var(--font-mono)' }}
        />

        <button
          type="button"
          className="btn btn-primary http-send-btn"
          disabled={sending}
          onClick={() => void handleSendRequest()}
        >
          <Send size={14} />
          <span>{sending ? 'Mengirim...' : 'Kirim Permintaan'}</span>
        </button>
      </div>

      {/* Authorization Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '8px 14px',
          backgroundColor: 'var(--bg-panel)',
          borderBottom: '1px solid var(--border-subtle)',
          flexWrap: 'wrap',
        }}
      >
        <label
          htmlFor="http-auth-header"
          style={{ fontSize: 12.5, color: 'var(--text-secondary)', minWidth: 135 }}
        >
          Header Authorization:
        </label>
        <input
          id="http-auth-header"
          type="text"
          className="field-input"
          value={authHeader}
          onChange={(e) => setAuthHeader(e.target.value)}
          placeholder="Bearer {{token}} (kosongkan jika tidak perlu)"
          style={{ flex: 1, padding: '6px 10px', fontFamily: 'var(--font-mono)', fontSize: 12.5 }}
        />
        {detectedToken && (
          <button
            type="button"
            className="btn btn-secondary"
            style={{ padding: '6px 10px', fontSize: 12 }}
            onClick={() => {
              setSavedToken(detectedToken);
              setAuthHeader(`Bearer ${detectedToken}`);
            }}
          >
            <KeyRound size={13} />
            <span>Pakai Token Hasil Login</span>
          </button>
        )}
      </div>

      {/* Body Editor (for POST / PUT) */}
      {method !== 'GET' && method !== 'DELETE' && (
        <div style={{ height: 185, borderBottom: '1px solid var(--border-subtle)' }}>
          <div
            style={{
              padding: '4px 14px',
              fontSize: 12,
              color: 'var(--text-secondary)',
              backgroundColor: 'var(--bg-panel)',
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            Body JSON
          </div>
          <div style={{ height: 155 }}>
            <CodeEditor
              filePath="request-body.json"
              value={body}
              theme={theme}
              onChange={setBody}
            />
          </div>
        </div>
      )}

      {/* Response & Recent Trace */}
      <div style={{ flex: 1, overflow: 'auto', padding: 14, backgroundColor: 'var(--bg-code)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
            Respons Server
          </span>
          {response && (
            <span
              style={{
                fontSize: 12.5,
                fontFamily: 'var(--font-mono)',
                fontWeight: 600,
                color:
                  response.status >= 200 && response.status < 300
                    ? 'var(--status-pass)'
                    : response.status >= 400
                      ? 'var(--status-fail)'
                      : 'var(--text-primary)',
              }}
            >
              Status {response.status} · {response.durationMs} ms
            </span>
          )}
        </div>

        {errorMsg && <p style={{ color: 'var(--status-fail)', fontSize: 13 }}>{errorMsg}</p>}

        {!response && !errorMsg && (
          <p style={{ color: 'var(--text-muted)', fontSize: 13, margin: 0 }}>
            Klik "Kirim Permintaan" untuk melihat respons JSON dari server simulasi.
          </p>
        )}

        {response && (
          <pre
            style={{
              margin: 0,
              padding: 12,
              backgroundColor: 'var(--bg-panel)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              fontFamily: 'var(--font-mono)',
              fontSize: 12.5,
              lineHeight: 1.55,
              overflowX: 'auto',
            }}
          >
            {JSON.stringify(response.body, null, 2)}
          </pre>
        )}

        {history.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>
              Permintaan yang sudah tercatat ({history.length} terakhir):
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {history.map((h, i) => (
                <div
                  key={i}
                  style={{
                    fontSize: 12,
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    gap: 10,
                  }}
                >
                  <span>{h.method}</span>
                  <span>{h.path}</span>
                  <span style={{ color: h.status < 300 ? 'var(--status-pass)' : 'var(--status-partial)' }}>
                    → {h.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
