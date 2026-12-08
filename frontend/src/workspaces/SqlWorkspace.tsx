import { useEffect, useState } from 'react';
import { Play, Send, RotateCcw, Database, ExternalLink, Trash2 } from 'lucide-react';
import { CodeEditor } from '../components/editor/CodeEditor';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { apiRequest, ApiError } from '../lib/api';
import type { ChallengeDetail, EvaluationResult, SandboxInstance } from '../types/api';

interface SqlWorkspaceProps {
  challenge: ChallengeDetail;
  files: Record<string, string>;
  theme: 'dark' | 'light';
  running: boolean;
  submitting: boolean;
  runResult: EvaluationResult | null;
  onChangeFile: (path: string, content: string) => void;
  onResetFiles: () => void;
  onRun: () => void;
  onSubmit: () => void;
}

export function SqlWorkspace({
  challenge,
  files,
  theme,
  running,
  submitting,
  runResult,
  onChangeFile,
  onResetFiles,
  onRun,
  onSubmit,
}: SqlWorkspaceProps) {
  const mainFile = challenge.editableFiles[0] || 'main.sql';
  const [confirmReset, setConfirmReset] = useState(false);

  // Integrated Task Companion phpMyAdmin (only shown when challenge/module enables it)
  const hasSandboxFeature =
    challenge.requiresSandbox === 'mysql_phpmyadmin' ||
    challenge.companionSandbox === 'mysql_phpmyadmin';
  const [sandboxOpen, setSandboxOpen] = useState(challenge.requiresSandbox === 'mysql_phpmyadmin');
  const [sandbox, setSandbox] = useState<SandboxInstance | null>(null);
  const [sandboxBusy, setSandboxBusy] = useState(false);
  const [sandboxErr, setSandboxErr] = useState('');
  const [pmaDirectUrl, setPmaDirectUrl] = useState('');
  const [confirmDeleteDb, setConfirmDeleteDb] = useState(false);

  const loadSandboxStatus = async () => {
    if (!hasSandboxFeature) return;
    try {
      const res = await apiRequest<{ sandbox: SandboxInstance | null }>('/api/sandboxes/mysql_phpmyadmin');
      setSandbox(res.sandbox);
      setSandboxErr('');
    } catch {
      // ignore if unavailable
    }
  };

  useEffect(() => {
    if (hasSandboxFeature && sandboxOpen) {
      void loadSandboxStatus();
    }
  }, [hasSandboxFeature, sandboxOpen]);

  const handleCreateSandbox = async () => {
    setSandboxBusy(true);
    setSandboxErr('');
    try {
      const res = await apiRequest<{ sandbox: SandboxInstance }>('/api/sandboxes/mysql_phpmyadmin', {
        method: 'POST',
      });
      setSandbox(res.sandbox);
    } catch (err) {
      setSandboxErr(err instanceof ApiError ? err.message : 'Gagal membuat database.');
    } finally {
      setSandboxBusy(false);
    }
  };

  const handleDeleteSandbox = async () => {
    setConfirmDeleteDb(false);
    setSandboxBusy(true);
    setSandboxErr('');
    try {
      await apiRequest('/api/sandboxes/mysql_phpmyadmin', { method: 'DELETE' });
      setSandbox(null);
      setPmaDirectUrl('');
    } catch (err) {
      setSandboxErr(err instanceof ApiError ? err.message : 'Gagal menghapus database.');
    } finally {
      setSandboxBusy(false);
    }
  };

  const handleOpenPMA = async () => {
    setSandboxBusy(true);
    setSandboxErr('');
    setPmaDirectUrl('');
    try {
      const res = await apiRequest<{ token: string; signonUrl: string }>('/api/sandboxes/mysql_phpmyadmin/session', {
        method: 'POST',
      });
      const signonRes = await fetch(res.signonUrl, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'X-Requested-With': 'fetch',
          Accept: 'application/json',
        },
        body: new URLSearchParams({ token: res.token }).toString(),
      });
      if (!signonRes.ok) {
        const msg = (await signonRes.text()).trim();
        throw new Error(msg || 'Gagal membuat sesi pengelola database.');
      }
      const data = (await signonRes.json()) as { redirectUrl?: string };
      const targetUrl = data.redirectUrl || '/pma/';
      const popup = window.open(targetUrl, '_blank', 'noopener');
      if (!popup) {
        setPmaDirectUrl(targetUrl);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setSandboxErr(err.message);
      } else if (err instanceof Error) {
        setSandboxErr(err.message);
      } else {
        setSandboxErr('Gagal membuka pengelola database.');
      }
    } finally {
      setSandboxBusy(false);
    }
  };

  const columns = runResult?.runtimeOutput?.columns || [];
  const rows = runResult?.runtimeOutput?.rows || [];
  const stderr = runResult?.runtimeOutput?.stderr || '';
  const affected = runResult?.runtimeOutput?.affectedRows;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Editor Toolbar */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 13, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
            {mainFile}
          </span>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Ctrl+Space saran kode · Ctrl+Enter jalankan
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {hasSandboxFeature && (
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '6px 10px', fontSize: 12.5 }}
              onClick={() => setSandboxOpen((v) => !v)}
            >
              <Database size={14} />
              <span>{sandboxOpen ? 'Tutup Pengelola Database' : 'Pengelola Database'}</span>
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: '6px 10px', fontSize: 12.5 }}
            onClick={() => setConfirmReset(true)}
          >
            <RotateCcw size={14} />
            <span>Reset</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={running || submitting}
            onClick={onRun}
            style={{ padding: '6px 12px', fontSize: 13 }}
          >
            <Play size={14} />
            <span>{running ? 'Menjalankan...' : 'Coba Jalankan'}</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={running || submitting}
            onClick={onSubmit}
            style={{ padding: '6px 14px', fontSize: 13 }}
          >
            <Send size={14} />
            <span>{submitting ? 'Memeriksa...' : 'Periksa Jawaban'}</span>
          </button>
        </div>
      </div>

      {/* Monaco SQL Editor */}
      <div style={{ flex: 1, minHeight: 240 }}>
        <CodeEditor
          filePath={mainFile}
          modelScope={challenge.id}
          value={files[mainFile] || ''}
          theme={theme}
          sqlSchema={challenge.editorHints?.schema}
          onChange={(val) => onChangeFile(mainFile, val)}
          onRun={onRun}
          onSubmit={onSubmit}
        />
      </div>

      {/* Companion phpMyAdmin Panel (only when toggled inside SQL task) */}
      {hasSandboxFeature && sandboxOpen && (
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: 'var(--bg-panel)',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 600 }}>Pengelola Database Pribadi (phpMyAdmin)</div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                {sandbox
                  ? `Database aktif: ${sandbox.databaseName} (${sandbox.tableCount} tabel · ${(sandbox.sizeBytes / 1024).toFixed(1)} KB / ${(sandbox.quotaBytes / (1024 * 1024)).toFixed(0)} MB)`
                  : 'Anda dapat membuat 1 database latihan pribadi untuk mencoba import/export .sql secara visual.'}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {!sandbox ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={sandboxBusy}
                  onClick={() => void handleCreateSandbox()}
                  style={{ padding: '6px 12px', fontSize: 12.5 }}
                >
                  <Database size={14} />
                  <span>{sandboxBusy ? 'Menyiapkan...' : 'Buat Database Latihan'}</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={sandboxBusy}
                    onClick={() => void handleOpenPMA()}
                    style={{ padding: '6px 12px', fontSize: 12.5 }}
                  >
                    <ExternalLink size={14} />
                    <span>Buka Pengelola Database</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={sandboxBusy}
                    onClick={() => setConfirmDeleteDb(true)}
                    style={{ padding: '6px 10px', fontSize: 12.5 }}
                  >
                    <Trash2 size={14} />
                    <span>Hapus Database</span>
                  </button>
                </>
              )}
            </div>
          </div>
          {pmaDirectUrl && (
            <p style={{ margin: '8px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Sesi database sudah aktif. Jika tab baru diblokir browser,{' '}
              <a
                href={pmaDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--accent)', textDecoration: 'underline' }}
              >
                klik di sini untuk membuka phpMyAdmin
              </a>
              .
            </p>
          )}
          {sandboxErr && (
            <p style={{ margin: '8px 0 0', fontSize: 12.5, color: 'var(--status-fail)' }}>{sandboxErr}</p>
          )}
        </div>
      )}

      {/* SQL Query Output / Table Preview */}
      <div
        style={{
          height: 210,
          overflow: 'auto',
          backgroundColor: 'var(--bg-code)',
          borderTop: '1px solid var(--border-subtle)',
          padding: 12,
        }}
      >
        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
          Hasil Eksekusi SQL
          {runResult ? ` · ${runResult.executionTimeMs} ms` : ''}
        </div>

        {!runResult && (
          <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
            Klik "Coba Jalankan" untuk melihat hasil query Anda di sini.
          </p>
        )}

        {stderr && (
          <pre
            style={{
              margin: 0,
              padding: 10,
              backgroundColor: 'var(--status-fail-soft)',
              color: 'var(--status-fail)',
              borderRadius: 'var(--radius-sm)',
              fontFamily: 'var(--font-mono)',
              fontSize: 12.5,
              whiteSpace: 'pre-wrap',
            }}
          >
            {stderr}
          </pre>
        )}

        {!stderr && columns.length > 0 && (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, fontFamily: 'var(--font-mono)' }}>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th
                    key={c}
                    style={{
                      textAlign: 'left',
                      padding: '6px 10px',
                      borderBottom: '1px solid var(--border-strong)',
                      color: 'var(--text-secondary)',
                      fontWeight: 600,
                    }}
                  >
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={idx}>
                  {row.map((cell, ci) => (
                    <td
                      key={ci}
                      style={{
                        padding: '6px 10px',
                        borderBottom: '1px solid var(--border-subtle)',
                        color: cell === null ? 'var(--text-muted)' : 'var(--text-primary)',
                      }}
                    >
                      {cell === null ? 'NULL' : String(cell)}
                    </td>
                  ))}
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={columns.length} style={{ padding: '10px', color: 'var(--text-muted)' }}>
                    Query berhasil dijalankan, 0 baris dikembalikan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}

        {!stderr && columns.length === 0 && runResult && (
          <p style={{ fontSize: 13, color: 'var(--status-pass)', margin: 0 }}>
            Perintah berhasil dijalankan ({affected ?? 0} baris terpengaruh).
          </p>
        )}
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Kembalikan Kode Awal?"
        message="Semua perubahan SQL yang Anda ketik di latihan ini akan diganti kembali ke template awal."
        confirmLabel="Ya, Kembalikan"
        destructive
        onConfirm={() => {
          setConfirmReset(false);
          onResetFiles();
        }}
        onCancel={() => setConfirmReset(false)}
      />

      <ConfirmDialog
        open={confirmDeleteDb}
        title="Hapus Database Latihan?"
        message="Seluruh tabel dan data di database pribadi Anda akan dihapus permanen agar Anda bisa membuat database baru yang bersih."
        confirmLabel="Hapus Database"
        destructive
        onConfirm={() => void handleDeleteSandbox()}
        onCancel={() => setConfirmDeleteDb(false)}
      />
    </div>
  );
}
