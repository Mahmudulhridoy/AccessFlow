import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { alertBox, btnDark, card } from '../utils/ui';
import AppLayout from './AppLayout';
import StatCard from './StatCard';

const MONITORING_KEY = 'accessflow_monitoring_prefs';

function loadMonitoringPrefs() {
  try {
    return JSON.parse(localStorage.getItem(MONITORING_KEY) || '{}');
  } catch {
    return {};
  }
}

export default function Dashboard() {
  const [projects, setProjects] = useState([]);
  const [scansByProject, setScansByProject] = useState({});
  const [monitoring, setMonitoring] = useState(loadMonitoringPrefs);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/projects')
      .then(async (res) => {
        const projs = res.data.projects || [];
        setProjects(projs);
        const entries = await Promise.all(
          projs.map(async (p) => {
            try {
              const sRes = await api.get(`/projects/${p.id}/scans`);
              return [p.id, sRes.data.scans || []];
            } catch {
              return [p.id, []];
            }
          })
        );
        setScansByProject(Object.fromEntries(entries));
      })
      .catch(() => setError('Could not load your projects'))
      .finally(() => setLoading(false));
  }, []);

  const toggleMonitor = (e, projectId) => {
    e.preventDefault();
    e.stopPropagation();
    const next = { ...monitoring, [projectId]: !monitoring[projectId] };
    setMonitoring(next);
    localStorage.setItem(MONITORING_KEY, JSON.stringify(next));
  };

  // Compute executive telemetry across all projects
  const metrics = useMemo(() => {
    const allScans = Object.values(scansByProject).flat();
    const completedScans = allScans.filter(
      (s) => s.status === 'COMPLETED' || s.status === 'COMPLETED_WITH_WARNINGS'
    );

    const scores = completedScans.map((s) => {
      const issues = s.findingCount ?? 0;
      return Math.max(12, Math.min(100, 100 - issues * 6));
    });

    const avgScore = scores.length
      ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
      : null;

    const totalFindings = completedScans.reduce((sum, s) => sum + (s.findingCount || 0), 0);
    const estHours = Math.round((totalFindings * 15) / 60);
    const monitoredCount = projects.filter((p) => monitoring[p.id]).length;

    const recentTrend = completedScans
      .slice()
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .slice(-8)
      .map((s) => ({
        id: s.id,
        label: new Date(s.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        score: Math.max(12, Math.min(100, 100 - (s.findingCount ?? 0) * 6)),
        issues: s.findingCount ?? 0,
      }));

    return {
      totalScans: allScans.length,
      avgScore,
      estHours,
      monitoredCount,
      recentTrend,
    };
  }, [scansByProject, projects, monitoring]);

  return (
    <AppLayout title="Executive Dashboard">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold">Executive Accessibility Dashboard</h1>
          <p className="mt-0.5 text-xs text-muted">
            Portfolio health score, remediation effort estimation, and scheduled monitoring status.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/analytics"
            className="rounded-full border border-line bg-ivory px-4 py-2 text-xs font-bold text-ink hover:bg-cream-deep"
          >
            Analytics
          </Link>
          <Link
            to="/issues"
            className="rounded-full border border-line bg-ivory px-4 py-2 text-xs font-bold text-ink hover:bg-cream-deep"
          >
            Issue Explorer
          </Link>
          <Link to="/projects/new" className={btnDark}>New project</Link>
        </div>
      </div>

      {error && <p role="alert" className={`${alertBox} mt-5`}>{error}</p>}

      {/* Executive KPI Cards */}
      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon="folder"
          label="Total Projects"
          note={`${metrics.monitoredCount} scheduled weekly`}
          value={loading ? '-' : projects.length}
        />
        <StatCard
          icon="check"
          label="Portfolio Health Score"
          note={metrics.avgScore !== null ? 'Across completed scans' : 'Run a scan to score'}
          value={loading ? '-' : metrics.avgScore !== null ? `${metrics.avgScore}/100` : 'N/A'}
        />
        <StatCard
          icon="globe"
          label="Total Audits Run"
          note="Automated + AI verified"
          value={loading ? '-' : metrics.totalScans}
        />
        <StatCard
          icon="eye"
          label="Est. Fix Effort"
          note="Sprint planning (~15m / rule)"
          value={loading ? '-' : `${metrics.estHours} hrs`}
        />
      </div>

      {/* Accessibility Score Trend Chart */}
      {metrics.recentTrend.length > 0 && (
        <section className={`${card} mt-5`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">Accessibility Score Trend</h2>
              <p className="text-xs text-muted">Chronological compliance score progression across recent scans</p>
            </div>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
              Latest {metrics.recentTrend.length} Scans
            </span>
          </div>

          <div className="mt-5 flex items-end gap-3 h-40 pt-4 border-b border-line pb-2">
            {metrics.recentTrend.map((pt) => (
              <Link
                key={pt.id}
                to={`/scans/${pt.id}`}
                title={`Scan #${pt.id}: Score ${pt.score}/100 (${pt.issues} issues)`}
                className="group flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
              >
                <span className="text-[11px] font-bold text-ink opacity-80 group-hover:opacity-100">
                  {pt.score}%
                </span>
                <div
                  className={`w-full max-w-[44px] rounded-t-lg transition-all ${
                    pt.score >= 80 ? 'bg-emerald-500' : pt.score >= 55 ? 'bg-brand' : 'bg-amber-500'
                  } group-hover:brightness-110`}
                  style={{ height: `${Math.max(12, pt.score)}%` }}
                />
                <span className="text-[10px] font-mono text-muted truncate max-w-full">
                  {pt.label}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Projects & Scheduled Monitoring */}
      <section className={`${card} mt-5`}>
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">Projects &amp; Scheduled Monitoring</h2>
          <span className="text-xs text-muted">Click schedule pill to enable weekly score-drop alerts</span>
        </div>
        {loading && <p className="mt-4 text-muted">Loading...</p>}
        {!loading && !error && projects.length === 0 && (
          <p className="mt-4 text-muted">
            You don&apos;t have any projects yet. Create one to start scanning a page.
          </p>
        )}
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => {
            const pScans = scansByProject[p.id] || [];
            const latest = pScans[0];
            const latestScore = latest && latest.findingCount !== null
              ? Math.max(12, Math.min(100, 100 - latest.findingCount * 6))
              : null;
            const isMonitored = !!monitoring[p.id];

            return (
              <li key={p.id}>
                <Link
                  to={`/projects/${p.id}`}
                  className="flex h-full flex-col justify-between rounded-[12px] border border-line p-4 hover:border-brand focus-visible:outline-2 focus-visible:outline-brand transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-ink">{p.name}</h3>
                      {latestScore !== null && (
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          latestScore >= 80 ? 'bg-emerald-100 text-emerald-800' : latestScore >= 55 ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {latestScore}/100
                        </span>
                      )}
                    </div>
                    <p className="mt-1 break-all text-[13px] text-muted">{p.url}</p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-line/60 pt-3 text-xs">
                    <span className="text-muted">
                      {pScans.length} scan{pScans.length === 1 ? '' : 's'}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => toggleMonitor(e, p.id)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition-colors ${
                        isMonitored
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-page text-muted border border-line hover:text-ink'
                      }`}
                    >
                      {isMonitored ? 'Weekly Alert: ON' : 'Enable Weekly Alert'}
                    </button>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </AppLayout>
  );
}
