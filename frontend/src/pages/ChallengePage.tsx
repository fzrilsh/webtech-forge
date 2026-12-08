import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowLeft, ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import { apiRequest, ApiError, subscribeSubmission } from '../lib/api';
import { SqlWorkspace } from '../workspaces/SqlWorkspace';
import { HttpWorkspace } from '../workspaces/HttpWorkspace';
import { MultiFileWorkspace } from '../workspaces/MultiFileWorkspace';
import { ReactPreviewWorkspace } from '../workspaces/ReactPreviewWorkspace';
import type { ChallengeDetail, EvaluationResult, SubmissionRecord } from '../types/api';

interface ChallengePageProps {
  theme: 'dark' | 'light';
}

export function ChallengePage({ theme }: ChallengePageProps) {
  const { id } = useParams<{ id: string }>();
  const [challenge, setChallenge] = useState<ChallengeDetail | null>(null);
  const [files, setFiles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [leftTab, setLeftTab] = useState<'materi' | 'hasil' | 'riwayat'>('materi');
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [runResult, setRunResult] = useState<EvaluationResult | null>(null);
  const [evalResult, setEvalResult] = useState<EvaluationResult | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [saveNote, setSaveNote] = useState('');

  const unsubRef = useRef<(() => void) | null>(null);
  const draftTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError('');
    setRunResult(null);
    setEvalResult(null);
    setLeftTab('materi');

    const load = async () => {
      try {
        const [cRes, sRes] = await Promise.all([
          apiRequest<{ challenge: ChallengeDetail }>(`/api/challenges/${id}`),
          apiRequest<{ submissions: SubmissionRecord[] }>(`/api/challenges/${id}/submissions`),
        ]);
        if (!active) return;
        const ch = cRes.challenge;
        setChallenge(ch);
        setSubmissions(sRes.submissions);

        // Merge starterFiles <- draftFiles <- localStorage draft
        let localDraft: Record<string, string> | null = null;
        try {
          const raw = localStorage.getItem(`wtf_draft_${ch.id}`);
          if (raw) localDraft = JSON.parse(raw) as Record<string, string>;
        } catch {
          // ignore
        }
        setFiles({
          ...ch.starterFiles,
          ...(ch.draftFiles || {}),
          ...(localDraft || {}),
        });
      } catch (err) {
        if (active) setError(err instanceof ApiError ? err.message : 'Gagal memuat latihan.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();

    return () => {
      active = false;
      unsubRef.current?.();
      if (draftTimerRef.current) window.clearTimeout(draftTimerRef.current);
    };
  }, [id]);

  const handleChangeFile = (path: string, content: string) => {
    if (challenge && !challenge.editableFiles.includes(path)) return;
    setFiles((prev) => {
      const next = { ...prev, [path]: content };
      if (challenge) {
        try {
          localStorage.setItem(`wtf_draft_${challenge.id}`, JSON.stringify(next));
        } catch {
          // ignore
        }
        if (draftTimerRef.current) window.clearTimeout(draftTimerRef.current);
        draftTimerRef.current = window.setTimeout(() => {
          void apiRequest(`/api/challenges/${challenge.id}/draft`, {
            method: 'PUT',
            body: JSON.stringify({ files: next }),
          }).then(() => setSaveNote('Tersimpan')).catch(() => {});
        }, 1200);
      }
      return next;
    });
  };

  const handleResetFiles = () => {
    if (!challenge) return;
    const resetCopy = { ...challenge.starterFiles };
    setFiles(resetCopy);
    try {
      localStorage.removeItem(`wtf_draft_${challenge.id}`);
    } catch {
      // ignore
    }
    void apiRequest(`/api/challenges/${challenge.id}/draft`, {
      method: 'PUT',
      body: JSON.stringify({ files: resetCopy }),
    });
  };

  const handleRun = async () => {
    if (!challenge) return;
    setRunning(true);
    try {
      const res = await apiRequest<{ result: EvaluationResult }>(`/api/challenges/${challenge.id}/run`, {
        method: 'POST',
        body: JSON.stringify({ files }),
      });
      setRunResult(res.result);
    } catch (err) {
      setRunResult({
        submissionId: '',
        status: 'error',
        score: 0,
        maxScore: challenge.maxScore,
        executionTimeMs: 0,
        rubricResults: [],
        runtimeOutput: { stderr: err instanceof ApiError ? err.message : 'Gagal menjalankan kode.' },
      });
    } finally {
      setRunning(false);
    }
  };

  const refreshSubmissions = async (challengeId: string) => {
    try {
      const sRes = await apiRequest<{ submissions: SubmissionRecord[] }>(`/api/challenges/${challengeId}/submissions`);
      setSubmissions(sRes.submissions);
    } catch {
      // ignore
    }
  };

  const handleSubmit = async () => {
    if (!challenge) return;
    setSubmitting(true);
    setLeftTab('hasil');
    setEvalResult({
      submissionId: '',
      status: 'queued',
      score: 0,
      maxScore: challenge.maxScore,
      executionTimeMs: 0,
      rubricResults: [],
      runtimeOutput: {},
    });

    try {
      const payloadFiles = challenge.editableFiles.length > 0 ? files : {};
      const res = await apiRequest<{ submissionId: string; status?: string; result?: EvaluationResult }>(
        `/api/challenges/${challenge.id}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({ files: payloadFiles }),
        }
      );

      if (res.result) {
        setEvalResult(res.result);
        setSubmitting(false);
        void refreshSubmissions(challenge.id);
        return;
      }

      unsubRef.current?.();
      unsubRef.current = subscribeSubmission(
        res.submissionId,
        (update) => {
          setEvalResult(update);
          if (['passed', 'partial', 'failed', 'error', 'timeout'].includes(update.status)) {
            setSubmitting(false);
            void refreshSubmissions(challenge.id);
          }
        },
        (errMsg) => {
          setSubmitting(false);
          setEvalResult((prev) =>
            prev
              ? { ...prev, status: 'error', runtimeOutput: { stderr: errMsg } }
              : null
          );
        }
      );
    } catch (err) {
      setSubmitting(false);
      setEvalResult({
        submissionId: '',
        status: 'error',
        score: 0,
        maxScore: challenge.maxScore,
        executionTimeMs: 0,
        rubricResults: [],
        runtimeOutput: { stderr: err instanceof ApiError ? err.message : 'Gagal mengirim jawaban.' },
      });
    }
  };

  if (loading) {
    return (
      <main style={{ padding: 32, color: 'var(--text-secondary)' }}>
        Menyiapkan ruang praktik...
      </main>
    );
  }

  if (error || !challenge) {
    return (
      <main style={{ padding: 32, color: 'var(--status-fail)' }}>
        {error || 'Latihan tidak ditemukan.'}
      </main>
    );
  }

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(280px, 38%) minmax(0, 1fr)',
        height: 'calc(100vh - 56px)',
        overflow: 'hidden',
      }}
    >
      {/* Left Pane: Materi, Penilaian, Riwayat */}
      <aside
        style={{
          display: 'flex',
          flexDirection: 'column',
          borderRight: '1px solid var(--border-subtle)',
          backgroundColor: 'var(--bg-panel)',
          minHeight: 0,
          minWidth: 0,
        }}
      >
        <div
          style={{
            padding: '12px 18px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <Link
            to="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 13,
              color: 'var(--text-secondary)',
            }}
          >
            <ArrowLeft size={14} />
            <span>Kembali ke Dashboard</span>
          </Link>
          {saveNote && <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{saveNote}</span>}
        </div>

        {/* Left Tabs */}
        <div
          style={{
            display: 'flex',
            borderBottom: '1px solid var(--border-subtle)',
            padding: '0 18px',
            gap: 18,
          }}
        >
          {[
            { id: 'materi', label: 'Materi & Tugas' },
            { id: 'hasil', label: 'Hasil Pemeriksaan' },
            { id: 'riwayat', label: `Riwayat (${submissions.length})` },
          ].map((tab) => {
            const active = leftTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLeftTab(tab.id as 'materi' | 'hasil' | 'riwayat')}
                style={{
                  padding: '10px 2px',
                  border: 'none',
                  borderBottom: active ? '2px solid var(--accent)' : '2px solid transparent',
                  background: 'transparent',
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  fontSize: 13.5,
                  fontWeight: active ? 600 : 500,
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Left Content Area */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '18px 20px' }}>
          {leftTab === 'materi' && (
            <div className="lesson-prose">
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 4 }}>
                {challenge.module.title}
              </div>
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  table: ({ children, ...props }) => (
                    <div className="lesson-table-wrap">
                      <table {...props}>{children}</table>
                    </div>
                  ),
                }}
              >
                {challenge.instructionMd}
              </ReactMarkdown>
            </div>
          )}

          {leftTab === 'hasil' && (
            <div>
              {!evalResult ? (
                <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
                  Belum ada pemeriksaan pada sesi ini. Klik <strong>Periksa Jawaban</strong> untuk mendapatkan skor dan umpan balik tiap kriteria.
                </p>
              ) : evalResult.status === 'queued' || evalResult.status === 'running' ? (
                <p style={{ fontSize: 14, color: 'var(--accent)' }}>
                  Sedang memeriksa jawaban Anda di ruang uji terisolasi...
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div
                    style={{
                      padding: 16,
                      backgroundColor: 'var(--bg-canvas)',
                      border: '1px solid var(--border-subtle)',
                      borderLeft: `4px solid ${
                        evalResult.status === 'passed'
                          ? 'var(--status-pass)'
                          : evalResult.status === 'partial'
                            ? 'var(--status-partial)'
                            : 'var(--status-fail)'
                      }`,
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                      {evalResult.status === 'passed'
                        ? 'Semua Kriteria Lolos'
                        : evalResult.status === 'partial'
                          ? 'Sebagian Kriteria Lolos'
                          : 'Perlu Diperbaiki'}
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 650, marginTop: 4 }}>
                      Skor: {evalResult.score} / {evalResult.maxScore}
                    </div>
                  </div>

                  {evalResult.runtimeOutput?.stderr && (
                    <pre
                      style={{
                        margin: 0,
                        padding: 12,
                        backgroundColor: 'var(--status-fail-soft)',
                        color: 'var(--status-fail)',
                        borderRadius: 'var(--radius-sm)',
                        fontFamily: 'var(--font-mono)',
                        fontSize: 12,
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      {evalResult.runtimeOutput.stderr}
                    </pre>
                  )}

                  {evalResult.rubricResults.map((r) => (
                    <div
                      key={r.criteriaId}
                      style={{
                        padding: '12px 14px',
                        backgroundColor: 'var(--bg-canvas)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                          {r.passed ? (
                            <CheckCircle2 size={16} color="var(--status-pass)" style={{ flexShrink: 0, marginTop: 2 }} />
                          ) : (
                            <XCircle size={16} color="var(--status-fail)" style={{ flexShrink: 0, marginTop: 2 }} />
                          )}
                          <span style={{ fontSize: 13.5, fontWeight: 550 }}>{r.title}</span>
                        </div>
                        <span
                          style={{
                            fontSize: 12.5,
                            fontWeight: 600,
                            color: r.passed ? 'var(--status-pass)' : 'var(--status-fail)',
                            flexShrink: 0,
                          }}
                        >
                          {r.score}/{r.maxScore}
                        </span>
                      </div>
                      {r.feedback && (
                        <p style={{ margin: '6px 0 0 24px', fontSize: 13, color: 'var(--text-secondary)' }}>
                          {r.feedback}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {leftTab === 'riwayat' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {submissions.length === 0 ? (
                <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
                  Belum ada riwayat pemeriksaan untuk latihan ini.
                </p>
              ) : (
                submissions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setEvalResult({
                        submissionId: s.id,
                        status: s.status,
                        score: s.score,
                        maxScore: s.maxScore,
                        executionTimeMs: s.executionTimeMs,
                        rubricResults: s.rubricResults || [],
                        runtimeOutput: s.runtimeOutput || {},
                      });
                      setLeftTab('hasil');
                    }}
                    style={{
                      textAlign: 'left',
                      padding: '10px 12px',
                      backgroundColor: 'var(--bg-canvas)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-sm)',
                      color: 'var(--text-primary)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                      {new Date(s.createdAt).toLocaleString('id-ID')}
                    </span>
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: 600,
                        color:
                          s.score >= s.maxScore
                            ? 'var(--status-pass)'
                            : s.score > 0
                              ? 'var(--status-partial)'
                              : 'var(--status-fail)',
                      }}
                    >
                      {s.score}/{s.maxScore}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Footer Prev / Next Challenge */}
        <div
          style={{
            padding: '10px 18px',
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          {challenge.prevChallengeId ? (
            <Link
              to={`/challenges/${challenge.prevChallengeId}`}
              className="btn btn-secondary"
              style={{ textDecoration: 'none', padding: '6px 12px', fontSize: 12.5 }}
            >
              <ArrowLeft size={13} />
              <span>Sebelumnya</span>
            </Link>
          ) : (
            <span />
          )}
          {challenge.nextChallengeId && (
            <Link
              to={`/challenges/${challenge.nextChallengeId}`}
              className="btn btn-secondary"
              style={{ textDecoration: 'none', padding: '6px 12px', fontSize: 12.5 }}
            >
              <span>Latihan Berikutnya</span>
              <ArrowRight size={13} />
            </Link>
          )}
        </div>
      </aside>

      {/* Right Pane: Workspace Registry */}
      <section style={{ minHeight: 0, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        {challenge.workspaceType === 'sql-ide' && (
          <SqlWorkspace
            key={challenge.id}
            challenge={challenge}
            files={files}
            theme={theme}
            running={running}
            submitting={submitting}
            runResult={runResult}
            onChangeFile={handleChangeFile}
            onResetFiles={handleResetFiles}
            onRun={() => void handleRun()}
            onSubmit={() => void handleSubmit()}
          />
        )}

        {challenge.workspaceType === 'http-client' && (
          <HttpWorkspace
            key={challenge.id}
            challenge={challenge}
            theme={theme}
            submitting={submitting}
            onSubmit={() => void handleSubmit()}
          />
        )}

        {challenge.workspaceType === 'multi-file-ide' && (
          <MultiFileWorkspace
            key={challenge.id}
            challenge={challenge}
            files={files}
            theme={theme}
            submitting={submitting}
            onChangeFile={handleChangeFile}
            onResetFiles={handleResetFiles}
            onSubmit={() => void handleSubmit()}
          />
        )}

        {challenge.workspaceType === 'sandpack-react' && (
          <ReactPreviewWorkspace
            key={challenge.id}
            challenge={challenge}
            files={files}
            theme={theme}
            submitting={submitting}
            onChangeFile={handleChangeFile}
            onResetFiles={handleResetFiles}
            onSubmit={() => void handleSubmit()}
          />
        )}
      </section>
    </div>
  );
}
