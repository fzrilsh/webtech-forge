import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { apiRequest, ApiError } from '../lib/api';
import { useAuth } from '../lib/authContext';
import type { AnalyticsResponse } from '../types/api';

interface MentorStudent {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  completed: number;
  totalChallenges: number;
  avgScore: number;
  totalAttempts: number;
}

interface InviteCodeItem {
  id: string;
  code: string;
  label: string;
  maxUses: number;
  usedCount: number;
  isActive: boolean;
}

export function AnalyticsPage() {
  const { user } = useAuth();
  const isMentor = user?.role === 'mentor' || user?.role === 'admin';

  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [students, setStudents] = useState<MentorStudent[]>([]);
  const [inviteCodes, setInviteCodes] = useState<InviteCodeItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [newCode, setNewCode] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [newMaxUses, setNewMaxUses] = useState('0');
  const [inviteErr, setInviteErr] = useState('');
  const [studentErr, setStudentErr] = useState('');
  const [studentBusyId, setStudentBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MentorStudent | null>(null);

  const loadPersonal = async () => {
    try {
      const res = await apiRequest<AnalyticsResponse>('/api/analytics/me');
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  const loadMentorData = async () => {
    if (!isMentor) return;
    try {
      const [sRes, iRes] = await Promise.all([
        apiRequest<{ students: MentorStudent[] }>('/api/mentor/analytics'),
        apiRequest<{ inviteCodes: InviteCodeItem[] }>('/api/admin/invite-codes'),
      ]);
      setStudents(sRes.students);
      setInviteCodes(iRes.inviteCodes);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isMentor) {
      void loadMentorData();
    } else {
      void loadPersonal();
    }
  }, [isMentor]);

  const handleCreateInvite = async (e: FormEvent) => {
    e.preventDefault();
    setInviteErr('');
    try {
      await apiRequest('/api/admin/invite-codes', {
        method: 'POST',
        body: JSON.stringify({
          code: newCode,
          label: newLabel,
          maxUses: Number(newMaxUses) || 0,
        }),
      });
      setNewCode('');
      setNewLabel('');
      setNewMaxUses('0');
      await loadMentorData();
    } catch (err) {
      setInviteErr(err instanceof ApiError ? err.message : 'Gagal membuat kode undangan.');
    }
  };

  const handleToggleInvite = async (item: InviteCodeItem) => {
    await apiRequest(`/api/admin/invite-codes/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    await loadMentorData();
  };

  const handleToggleStudentStatus = async (st: MentorStudent) => {
    setStudentErr('');
    setStudentBusyId(st.id);
    try {
      await apiRequest(`/api/admin/students/${st.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !st.isActive }),
      });
      await loadMentorData();
    } catch (err) {
      setStudentErr(err instanceof ApiError ? err.message : 'Gagal memperbarui status akun.');
    } finally {
      setStudentBusyId(null);
    }
  };

  const handleConfirmDeleteStudent = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    setStudentErr('');
    setStudentBusyId(target.id);
    try {
      await apiRequest(`/api/admin/students/${target.id}`, {
        method: 'DELETE',
      });
      await loadMentorData();
    } catch (err) {
      setStudentErr(err instanceof ApiError ? err.message : 'Gagal menghapus akun siswa.');
    } finally {
      setStudentBusyId(null);
    }
  };

  if (loading || (!isMentor && !data)) {
    return (
      <main style={{ maxWidth: 1020, margin: '0 auto', padding: '36px 24px', color: 'var(--text-secondary)' }}>
        {isMentor ? 'Memuat rekap siswa dan kelas...' : 'Memuat analitik belajar Anda...'}
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 1020, margin: '0 auto', padding: '32px 24px 64px' }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 650 }}>
          {isMentor ? 'Rekap Siswa & Manajemen Kelas' : 'Analitik Belajar Anda'}
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)' }}>
          {isMentor
            ? 'Pantau progres seluruh siswa, kelola status akun, dan atur kode undangan kelas.'
            : 'Ringkasan pencapaian, pemahaman tiap topik, dan bagian yang perlu Anda latih kembali.'}
        </p>
      </div>

      {!isMentor && data ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* 4 Key Figures */}
          <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14 }}>
            {[
              {
                label: 'Latihan Tuntas',
                value: `${data.summary.completedChallenges} / ${data.summary.totalChallenges}`,
              },
              {
                label: 'Rata-rata Skor Terbaik',
                value: `${data.summary.averageBestScore} / 100`,
              },
              {
                label: 'Total Pengiriman Kode',
                value: String(data.summary.totalAttempts),
              },
              {
                label: 'Hari Aktif Belajar',
                value: `${data.summary.activeDays} hari`,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                style={{
                  backgroundColor: 'var(--bg-panel)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  padding: '18px 20px',
                }}
              >
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 6 }}>{stat.label}</div>
                <div style={{ fontSize: 22, fontWeight: 650, letterSpacing: '-0.02em' }}>{stat.value}</div>
              </div>
            ))}
          </section>

          {/* Module & Topic Mastery */}
          <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 18 }}>
            <div
              style={{
                backgroundColor: 'var(--bg-panel)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-lg)',
                padding: 22,
              }}
            >
              <h2 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 650 }}>Progres per Bagian</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {data.modules.map((m) => {
                  const pct = m.total > 0 ? Math.round((m.completed / m.total) * 100) : 0;
                  return (
                    <div key={m.moduleId}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, marginBottom: 6 }}>
                        <span>{m.title}</span>
                        <span style={{ color: 'var(--text-secondary)' }}>
                          {m.completed}/{m.total} · Rata-rata {m.avgScore}
                        </span>
                      </div>
                      <div style={{ height: 6, backgroundColor: 'var(--bg-elevated)', borderRadius: 4, overflow: 'hidden' }}>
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
            </div>

            <div
              style={{
                backgroundColor: 'var(--bg-panel)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-lg)',
                padding: 22,
              }}
            >
              <h2 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 650 }}>Penguasaan per Topik</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {data.topics.slice(0, 8).map((t) => (
                  <div key={t.topic}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
                      <span>{t.topic}</span>
                      <span style={{ color: 'var(--text-secondary)' }}>{t.avgScore}%</span>
                    </div>
                    <div style={{ height: 5, backgroundColor: 'var(--bg-elevated)', borderRadius: 4, overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${t.avgScore}%`,
                          height: '100%',
                          backgroundColor:
                            t.avgScore >= 85
                              ? 'var(--status-pass)'
                              : t.avgScore >= 40
                                ? 'var(--status-partial)'
                                : 'var(--border-strong)',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Weak Criteria Patterns */}
          <section
            style={{
              backgroundColor: 'var(--bg-panel)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-lg)',
              padding: 22,
            }}
          >
            <h2 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 650 }}>Bagian yang Perlu Dilatih Lagi</h2>
            <p style={{ margin: '0 0 16px', fontSize: 13.5, color: 'var(--text-secondary)' }}>
              Pola kesalahan yang paling sering muncul dari percobaan Anda sebelumnya.
            </p>

            {data.weakPatterns.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-muted)' }}>
                Belum ada catatan kesalahan berulang. Mulai kerjakan latihan di Dashboard untuk melihat saran belajar Anda.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {data.weakPatterns.map((wp) => (
                  <div
                    key={`${wp.challengeId}:${wp.criteriaId}`}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 16,
                      padding: '12px 14px',
                      backgroundColor: 'var(--bg-canvas)',
                      border: '1px solid var(--border-subtle)',
                      borderLeft: '3px solid var(--status-partial)',
                      borderRadius: 'var(--radius-sm)',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 240 }}>
                      <div style={{ fontSize: 14, fontWeight: 550 }}>{wp.title}</div>
                      <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                        Latihan: {wp.challengeTitle} · Gagal {wp.failCount}x
                      </div>
                      {wp.lastFeedback && (
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
                          {wp.lastFeedback}
                        </div>
                      )}
                    </div>
                    <Link
                      to={`/challenges/${wp.challengeId}`}
                      className="btn btn-secondary"
                      style={{ textDecoration: 'none', padding: '6px 12px', fontSize: 12.5 }}
                    >
                      <span>Latih Lagi</span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Score Trend + Recent Attempts */}
          <section
            style={{
              backgroundColor: 'var(--bg-panel)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-lg)',
              padding: 22,
            }}
          >
            <h2 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 650 }}>Perkembangan Skor & Percobaan Terakhir</h2>
            {data.scoreTimeline.length > 1 && <ScoreTrendChart points={data.scoreTimeline} />}

            {data.recentAttempts.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-muted)' }}>
                Belum ada riwayat pengiriman jawaban.
              </p>
            ) : (
              <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column' }}>
                {data.recentAttempts.map((att, idx) => (
                  <div
                    key={att.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 4px',
                      borderTop: idx === 0 ? 'none' : '1px solid var(--border-subtle)',
                      fontSize: 13.5,
                      gap: 12,
                    }}
                  >
                    <div>
                      <Link to={`/challenges/${att.challengeId}`} style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                        {att.challengeTitle}
                      </Link>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {new Date(att.createdAt).toLocaleString('id-ID')}
                      </div>
                    </div>
                    <span
                      style={{
                        fontWeight: 600,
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
        </div>
      ) : (
        /* Mentor & Admin View inside Analitik */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <section
            style={{
              backgroundColor: 'var(--bg-panel)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-lg)',
              padding: 22,
              overflowX: 'auto',
            }}
          >
            <h2 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 650 }}>Rekap Progres & Akun Siswa</h2>
            {studentErr && <p className="field-error" style={{ margin: '0 0 12px' }}>{studentErr}</p>}
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-strong)', color: 'var(--text-secondary)' }}>
                  <th style={{ textAlign: 'left', padding: '8px 10px' }}>Nama</th>
                  <th style={{ textAlign: 'left', padding: '8px 10px' }}>Email</th>
                  <th style={{ textAlign: 'left', padding: '8px 10px' }}>Selesai</th>
                  <th style={{ textAlign: 'left', padding: '8px 10px' }}>Rata-rata Skor</th>
                  <th style={{ textAlign: 'left', padding: '8px 10px' }}>Total Percobaan</th>
                  <th style={{ textAlign: 'left', padding: '8px 10px' }}>Status</th>
                  <th style={{ textAlign: 'right', padding: '8px 10px' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {students.map((st) => {
                  const busy = studentBusyId === st.id;
                  return (
                    <tr key={st.id} style={{ borderBottom: '1px solid var(--border-subtle)', opacity: st.isActive ? 1 : 0.72 }}>
                      <td style={{ padding: '10px' }}>{st.name}</td>
                      <td style={{ padding: '10px', color: 'var(--text-secondary)' }}>{st.email}</td>
                      <td style={{ padding: '10px' }}>{st.completed} / {st.totalChallenges}</td>
                      <td style={{ padding: '10px', fontWeight: 600 }}>{st.avgScore}</td>
                      <td style={{ padding: '10px', color: 'var(--text-secondary)' }}>{st.totalAttempts}</td>
                      <td
                        style={{
                          padding: '10px',
                          fontWeight: 550,
                          color: st.isActive ? 'var(--status-pass)' : 'var(--text-muted)',
                        }}
                      >
                        {st.isActive ? 'Aktif' : 'Nonaktif'}
                      </td>
                      <td style={{ padding: '10px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            disabled={busy}
                            style={{ padding: '5px 10px', fontSize: 12.5 }}
                            onClick={() => void handleToggleStudentStatus(st)}
                          >
                            {st.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                          {!st.isActive && (
                            <button
                              type="button"
                              className="btn btn-danger"
                              disabled={busy}
                              style={{ padding: '5px 10px', fontSize: 12.5 }}
                              onClick={() => setDeleteTarget(st)}
                            >
                              <Trash2 size={13} />
                              <span>Hapus</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {students.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ padding: '14px 10px', color: 'var(--text-muted)' }}>
                      Belum ada siswa yang terdaftar.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </section>

          <section
            style={{
              backgroundColor: 'var(--bg-panel)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-lg)',
              padding: 22,
            }}
          >
            <h2 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 650 }}>Kelola Kode Undangan Kelas</h2>

            <form
              onSubmit={(e) => void handleCreateInvite(e)}
              style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}
            >
              <input
                type="text"
                required
                className="field-input"
                placeholder="Kode (mis. LKS2026B)"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                style={{ width: 170, fontFamily: 'var(--font-mono)' }}
              />
              <input
                type="text"
                className="field-input"
                placeholder="Keterangan kelas / angkatan"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                style={{ flex: 1, minWidth: 200 }}
              />
              <input
                type="number"
                min="0"
                className="field-input"
                placeholder="Kuota (0 = bebas)"
                value={newMaxUses}
                onChange={(e) => setNewMaxUses(e.target.value)}
                style={{ width: 130 }}
              />
              <button type="submit" className="btn btn-primary">
                <Plus size={14} />
                <span>Tambah Kode</span>
              </button>
            </form>
            {inviteErr && <p className="field-error" style={{ marginBottom: 12 }}>{inviteErr}</p>}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {inviteCodes.map((ic) => (
                <div
                  key={ic.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 14px',
                    backgroundColor: 'var(--bg-canvas)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-sm)',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 650 }}>{ic.code}</span>
                    {ic.label && <span style={{ marginLeft: 12, color: 'var(--text-secondary)', fontSize: 13 }}>{ic.label}</span>}
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                      Dipakai {ic.usedCount} kali {ic.maxUses > 0 ? `(batas ${ic.maxUses})` : '(tanpa batas)'}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '6px 12px', fontSize: 12.5 }}
                    onClick={() => void handleToggleInvite(ic)}
                  >
                    {ic.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Akun Siswa Permanen?"
        message={
          deleteTarget
            ? `Akun "${deleteTarget.name}" (${deleteTarget.email}), riwayat percobaan, dan database latihan MySQL pribadinya akan dihapus permanen.`
            : ''
        }
        confirmLabel="Hapus Permanen"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDeleteStudent()}
      />
    </main>
  );
}

function ScoreTrendChart({ points }: { points: Array<{ score: number; maxScore: number }> }) {
  const width = 640;
  const height = 120;
  const padX = 16;
  const padY = 14;
  const stepX = points.length > 1 ? (width - padX * 2) / (points.length - 1) : 0;

  const coords = points.map((p, i) => {
    const ratio = p.maxScore > 0 ? Math.min(1, p.score / p.maxScore) : 0;
    const x = padX + i * stepX;
    const y = height - padY - ratio * (height - padY * 2);
    return { x, y, score: p.score };
  });

  const pathD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: '100%', maxHeight: 130, display: 'block', backgroundColor: 'var(--bg-canvas)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}
      role="img"
      aria-label="Grafik perkembangan skor"
    >
      <line x1={padX} y1={padY} x2={width - padX} y2={padY} stroke="var(--border-subtle)" strokeDasharray="3 3" />
      <line x1={padX} y1={height / 2} x2={width - padX} y2={height / 2} stroke="var(--border-subtle)" strokeDasharray="3 3" />
      <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} stroke="var(--border-subtle)" />
      <path d={pathD} fill="none" stroke="var(--accent)" strokeWidth="2.2" />
      {coords.map((c, i) => (
        <circle key={i} cx={c.x} cy={c.y} r="3.5" fill="var(--accent)" />
      ))}
    </svg>
  );
}
