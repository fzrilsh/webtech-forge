import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Circle, ChevronDown, ChevronRight } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../lib/authContext';
import type { CourseDetail, CourseSummary } from '../types/api';

export function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<CourseSummary | null>(null);
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const listRes = await apiRequest<{ courses: CourseSummary[] }>('/api/courses');
        if (!active) return;
        const first = listRes.courses[0] || null;
        setSummary(first);
        if (first) {
          const detailRes = await apiRequest<{ course: CourseDetail }>(`/api/courses/${first.slug}`);
          if (active) setCourse(detailRes.course);
        }
      } catch {
        if (active) setError('Gagal memuat materi belajar.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <main className="dashboard-main" style={{ color: 'var(--text-secondary)' }}>
        Memuat materi belajar...
      </main>
    );
  }

  if (error || !summary || !course) {
    return (
      <main className="dashboard-main" style={{ color: 'var(--status-fail)' }}>
        {error || 'Belum ada materi yang dipublikasikan.'}
      </main>
    );
  }

  const pct = summary.totalChallenges > 0
    ? Math.round((summary.completedChallenges / summary.totalChallenges) * 100)
    : 0;

  return (
    <main className="dashboard-main">
      {/* Welcome & Continue Learning Hero (clean, no badges, no AI slop) */}
      <section className="dashboard-hero">
        <p style={{ margin: '0 0 6px', fontSize: 13.5, color: 'var(--text-secondary)' }}>
          Halo, {user?.name}
        </p>
        <h1 className="dashboard-hero-title">
          {course.title}
        </h1>
        <p style={{ margin: '0 0 22px', fontSize: 14.5, color: 'var(--text-secondary)', maxWidth: 680 }}>
          {course.description}
        </p>

        <div className="dashboard-hero-progress">
          <div style={{ flex: '1 1 220px', minWidth: 0, width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, fontSize: 13, marginBottom: 8 }}>
              <span style={{ color: 'var(--text-secondary)' }}>Progres Keseluruhan</span>
              <span style={{ fontWeight: 600 }}>
                {summary.completedChallenges} dari {summary.totalChallenges} latihan tuntas ({pct}%)
              </span>
            </div>
            <div
              style={{
                height: 7,
                backgroundColor: 'var(--bg-elevated)',
                borderRadius: 4,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${pct}%`,
                  height: '100%',
                  backgroundColor: pct === 100 ? 'var(--status-pass)' : 'var(--accent)',
                  transition: 'width 0.25s ease',
                }}
              />
            </div>
          </div>

          {summary.nextChallengeId && (
            <Link
              to={`/challenges/${summary.nextChallengeId}`}
              className="btn btn-primary dashboard-cta"
            >
              <span>Lanjutkan Belajar: {summary.nextChallengeTitle}</span>
              <ArrowRight size={15} />
            </Link>
          )}
        </div>
      </section>

      {/* Curriculum Modules List (Collapsible) */}
      <div className="dashboard-section-head">
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: 'var(--text-secondary)' }}>
          Daftar Materi ({course.modules.length} Bagian)
        </h2>
        {(() => {
          const allExpanded =
            course.modules.length > 0 && course.modules.every((m) => Boolean(expandedIds[m.id]));
          return (
            <button
              type="button"
              className="btn btn-ghost"
              style={{ fontSize: 13, padding: '6px 10px' }}
              onClick={() => {
                if (allExpanded) {
                  setExpandedIds({});
                } else {
                  const next: Record<string, boolean> = {};
                  for (const m of course.modules) next[m.id] = true;
                  setExpandedIds(next);
                }
              }}
            >
              {allExpanded ? 'Tutup semua' : 'Buka semua'}
            </button>
          );
        })()}
      </div>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {course.modules.map((mod, modIdx) => {
          const doneCount = mod.challenges.filter((c) => c.isCompleted).length;
          const isOpen = Boolean(expandedIds[mod.id]);
          const panelId = `module-panel-${mod.id}`;
          return (
            <div
              key={mod.id}
              style={{
                backgroundColor: 'var(--bg-panel)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-lg)',
                overflow: 'hidden',
              }}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                className="module-card-header"
                onClick={() =>
                  setExpandedIds((prev) => ({
                    ...prev,
                    [mod.id]: !prev[mod.id],
                  }))
                }
                style={{
                  borderBottom: isOpen ? '1px solid var(--border-subtle)' : 'none',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 4 }}>
                    Bagian {modIdx + 1}
                  </div>
                  <h3 style={{ margin: '0 0 4px', fontSize: 17, fontWeight: 650, color: 'var(--text-primary)' }}>
                    {mod.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
                    {mod.description}
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                  <span className="module-card-count">
                    {doneCount}/{mod.challenges.length} selesai
                  </span>
                  <ChevronDown
                    size={18}
                    color="var(--text-muted)"
                    style={{
                      transform: isOpen ? 'rotate(0deg)' : 'rotate(-90deg)',
                      transition: 'transform 0.18s ease',
                    }}
                  />
                </div>
              </button>

              {isOpen && (
                <div id={panelId}>
                  {mod.challenges.map((chl, cIdx) => {
                    let statusText = 'Belum dicoba';
                    let statusColor = 'var(--text-muted)';
                    if (chl.isCompleted) {
                      statusText = `Selesai · ${chl.bestScore}/${chl.maxScore}`;
                      statusColor = 'var(--status-pass)';
                    } else if (chl.attempts > 0) {
                      statusText = `Skor terbaik ${chl.bestScore}/${chl.maxScore}`;
                      statusColor = 'var(--status-partial)';
                    }

                    return (
                      <Link
                        key={chl.id}
                        to={`/challenges/${chl.id}`}
                        className="challenge-row"
                        style={{
                          borderTop: cIdx === 0 ? 'none' : '1px solid var(--border-subtle)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, minWidth: 0 }}>
                          <div style={{ paddingTop: 2, flexShrink: 0 }}>
                            {chl.isCompleted ? (
                              <CheckCircle2 size={17} color="var(--status-pass)" />
                            ) : (
                              <Circle size={17} color="var(--text-muted)" />
                            )}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 14.5, fontWeight: 550 }}>{chl.title}</div>
                            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
                              {chl.summary}
                            </div>
                          </div>
                        </div>

                        <div className="challenge-row-status">
                          <span style={{ color: statusColor }}>
                            {statusText}
                          </span>
                          <ChevronRight size={16} color="var(--text-muted)" />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </section>
    </main>
  );
}
