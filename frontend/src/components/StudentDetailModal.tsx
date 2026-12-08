import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, X } from 'lucide-react';
import { apiRequest, ApiError } from '../lib/api';
import type { StudentDetailResponse } from '../types/api';

interface StudentActionTarget {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
}

interface StudentDetailModalProps {
  studentId: string | null;
  busy: boolean;
  refreshTick: number;
  onClose: () => void;
  onToggleStatus: (student: StudentActionTarget) => Promise<void>;
  onRequestDelete: (student: StudentActionTarget) => void;
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return 'Belum ada';
  try {
    return new Date(iso).toLocaleString('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

export function StudentDetailModal({
  studentId,
  busy,
  refreshTick,
  onClose,
  onToggleStatus,
  onRequestDelete,
}: StudentDetailModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [detail, setDetail] = useState<StudentDetailResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (studentId && !dlg.open) {
      dlg.showModal();
    } else if (!studentId && dlg.open) {
      dlg.close();
    }
  }, [studentId]);

  // Fallback light-dismiss for browsers without HTMLDialogElement closedBy support
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg || 'closedBy' in HTMLDialogElement.prototype) return;

    const outside = (e: PointerEvent) => {
      const rect = dlg.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e) && dlg.open) {
        dlg.close();
      }
      pressedOutside = false;
    };

    dlg.addEventListener('pointerdown', onPointerDown);
    dlg.addEventListener('pointerup', onPointerUp);
    return () => {
      dlg.removeEventListener('pointerdown', onPointerDown);
      dlg.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  useEffect(() => {
    if (!studentId) {
      setDetail(null);
      setError('');
      return;
    }

    let active = true;
    setLoading(true);
    setError('');

    apiRequest<StudentDetailResponse>(`/api/admin/students/${studentId}`)
      .then((res) => {
        if (active) setDetail(res);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Gagal memuat detail peserta didik.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [studentId, refreshTick]);

  const student = detail?.student;
  const analytics = detail?.analytics;
  const sandbox = detail?.sandbox;

  return (
    <dialog
      ref={dialogRef}
      className="student-detail-dialog"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={() => {
        if (studentId) onClose();
      }}
    >
      <div className="student-detail-header">
        <div style={{ minWidth: 0 }}>
          <h1 id={titleId} style={{ margin: '0 0 4px', fontSize: 18, fontWeight: 650 }}>
            {student ? student.name : 'Detail Akun Peserta Didik'}
          </h1>
          <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', wordBreak: 'break-word' }}>
            {student ? student.email : 'Memuat informasi akun...'}
          </div>
        </div>
        <button
          type="button"
          className="btn btn-ghost"
          aria-label="Tutup detail peserta didik"
          onClick={onClose}
          style={{ padding: 6, flexShrink: 0 }}
        >
          <X size={16} />
        </button>
      </div>

      <div className="student-detail-body">
        {loading && !detail && (
          <div style={{ color: 'var(--text-secondary)', fontSize: 13.5 }}>
            Memuat detail akun dan progres belajar...
          </div>
        )}

        {error && (
          <p className="field-error" style={{ margin: 0 }}>
            {error}
          </p>
        )}

        {detail && student && analytics && (
          <>
            {/* Account & Invite Code Information */}
            <section
              style={{
                backgroundColor: 'var(--bg-canvas)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
                padding: '14px 16px',
              }}
            >
              <h2 style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 650 }}>
                Informasi Akun & Kode Undangan
              </h2>
              <div className="student-detail-kv-grid">
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 2 }}>
                    Status Akun
                  </div>
                  <div
                    style={{
                      fontSize: 13.5,
                      fontWeight: 600,
                      color: student.isActive ? 'var(--status-pass)' : 'var(--status-fail)',
                    }}
                  >
                    {student.isActive ? 'Aktif' : 'Nonaktif'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 2 }}>
                    Kode Undangan Pendaftaran
                  </div>
                  {student.inviteCode ? (
                    <div style={{ fontSize: 13.5 }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 650 }}>
                        {student.inviteCode.code}
                      </span>
                      {student.inviteCode.label && (
                        <span style={{ color: 'var(--text-secondary)', marginLeft: 6 }}>
                          ({student.inviteCode.label})
                        </span>
                      )}
                      {!student.inviteCode.isActive && (
                        <span style={{ color: 'var(--text-muted)', marginLeft: 6, fontSize: 12 }}>
                          [nonaktif]
                        </span>
                      )}
                    </div>
                  ) : (
                    <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      Tidak tercatat (daftar sebelum fitur ini)
                    </div>
                  )}
                </div>

                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 2 }}>
                    Tanggal Bergabung
                  </div>
                  <div style={{ fontSize: 13.5 }}>{formatDateTime(student.createdAt)}</div>
                </div>

                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 2 }}>
                    Sesi Login Aktif
                  </div>
                  <div style={{ fontSize: 13.5 }}>
                    {student.activeSessions} sesi aktif
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 2 }}>
                    Pengiriman Jawaban Terakhir
                  </div>
                  <div style={{ fontSize: 13.5 }}>
                    {formatDateTime(student.lastSubmissionAt)}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 2 }}>
                    Database Latihan (MySQL)
                  </div>
                  {sandbox ? (
                    <div style={{ fontSize: 13 }}>
                      <span style={{ fontFamily: 'var(--font-mono)' }}>{sandbox.databaseName}</span>
                      <span style={{ color: 'var(--text-secondary)', marginLeft: 6 }}>
                        ({(sandbox.sizeBytes / 1024).toFixed(1)} KB)
                      </span>
                    </div>
                  ) : (
                    <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Belum dibuat</div>
                  )}
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 2 }}>
                    ID Akun
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--text-secondary)',
                      wordBreak: 'break-all',
                    }}
                  >
                    {student.id}
                  </div>
                </div>
              </div>
            </section>

            {/* Progress Summary */}
            <section>
              <h2 style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 650 }}>
                Ringkasan Progres Belajar
              </h2>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                  gap: 10,
                  marginBottom: 16,
                }}
              >
                {[
                  {
                    label: 'Latihan Tuntas',
                    value: `${analytics.summary.completedChallenges} / ${analytics.summary.totalChallenges}`,
                  },
                  {
                    label: 'Rata-rata Skor',
                    value: `${analytics.summary.averageBestScore} / 100`,
                  },
                  {
                    label: 'Total Percobaan',
                    value: String(analytics.summary.totalAttempts),
                  },
                  {
                    label: 'Hari Aktif',
                    value: `${analytics.summary.activeDays} hari`,
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '10px 12px',
                    }}
                  >
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
                      {stat.label}
                    </div>
                    <div style={{ fontSize: 17, fontWeight: 650 }}>{stat.value}</div>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {analytics.modules.map((m) => {
                  const pct = m.total > 0 ? Math.round((m.completed / m.total) * 100) : 0;
                  return (
                    <div key={m.moduleId}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4, gap: 8 }}>
                        <span>{m.title}</span>
                        <span style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                          {m.completed}/{m.total} · Rata-rata {m.avgScore}
                        </span>
                      </div>
                      <div style={{ height: 5, backgroundColor: 'var(--bg-elevated)', borderRadius: 4, overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${pct}%`,
                            height: '100%',
                            backgroundColor: pct === 100 ? 'var(--status-pass)' : 'var(--accent)',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Recent Submissions */}
            <section>
              <h2 style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 650 }}>
                Percobaan Terakhir
              </h2>
              {analytics.recentAttempts.length === 0 ? (
                <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
                  Peserta didik ini belum mengirimkan jawaban latihan.
                </p>
              ) : (
                <div
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '4px 12px',
                  }}
                >
                  {analytics.recentAttempts.slice(0, 6).map((att, idx) => (
                    <div
                      key={att.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                        padding: '8px 0',
                        borderTop: idx === 0 ? 'none' : '1px solid var(--border-subtle)',
                        fontSize: 13,
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <Link
                          to={`/challenges/${att.challengeId}`}
                          onClick={onClose}
                          style={{ color: 'var(--text-primary)', fontWeight: 500 }}
                        >
                          {att.challengeTitle}
                        </Link>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          {formatDateTime(att.createdAt)}
                        </div>
                      </div>
                      <span
                        style={{
                          fontWeight: 600,
                          whiteSpace: 'nowrap',
                          color:
                            att.score >= att.maxScore
                              ? 'var(--status-pass)'
                              : att.score > 0
                                ? 'var(--status-partial)'
                                : 'var(--status-fail)',
                        }}
                      >
                        {att.score}/{att.maxScore}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>

      <div className="student-detail-footer">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {student && (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={busy}
                onClick={() => void onToggleStatus(student)}
                style={{ padding: '7px 12px', fontSize: 13 }}
              >
                {student.isActive ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}
              </button>
              {!student.isActive && (
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={busy}
                  onClick={() => {
                    onClose();
                    onRequestDelete(student);
                  }}
                  style={{ padding: '7px 12px', fontSize: 13 }}
                >
                  <Trash2 size={13} />
                  <span>Hapus Akun</span>
                </button>
              )}
            </>
          )}
        </div>

        <button
          type="button"
          className="btn btn-primary"
          autoFocus
          onClick={onClose}
          style={{ padding: '7px 16px', fontSize: 13 }}
        >
          Tutup
        </button>
      </div>
    </dialog>
  );
}
