import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { ACTIVE_STATUSES, STATUS_LABELS, statusBadge } from '../utils/scanStatus';
import {
  IMPACT_COLORS,
  IMPACT_LABELS,
  OUTCOME_COLORS,
  PRIORITY_COLORS,
  PRIORITY_LABELS,
  PRIORITY_ORDER,
  principleCounts,
  calculateHealthScore,
} from '../utils/findings';
import { getDefects } from '../utils/defects';
import { downloadScanPdf } from '../utils/pdfReport';
import { alertBox, btnLight } from '../utils/ui';
import AppLayout from './AppLayout';
import { ChartCard, Donut, HBars } from './Charts';
import FindingsView, { ScanWarnings } from './FindingsView';
import DefectTracker from './DefectTracker';
import VisualViolationOverlay from './VisualViolationOverlay';
import ContrastCheckerTool from './ContrastCheckerTool';
import VpatReportModal from './VpatReportModal';
import CiCdIntegrationModal from './CiCdIntegrationModal';
import FocusFlowVisualizer from './FocusFlowVisualizer';
import CognitiveAccessibilityWidget from './CognitiveAccessibilityWidget';
import RemediationSandbox from './RemediationSandbox';
import TouchTargetAuditor from './TouchTargetAuditor';
import LegalRiskAnalyzer from './LegalRiskAnalyzer';
import AccessibilityDebtWidget from './AccessibilityDebtWidget';
import ATCompatibilityMatrix from './ATCompatibilityMatrix';
import TesterWorkbench from './TesterWorkbench';
import MultilingualAuditWidget from './MultilingualAuditWidget';

function Kpi({ label, value, note }) {
  return (
    <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
      <p className="text-[12px] font-semibold uppercase tracking-wide text-white/70">{label}</p>
      <p className="mt-1 text-3xl font-bold leading-none">{value}</p>
      {note && <p className="mt-1.5 text-[12px] text-white/70">{note}</p>}
    </div>
  );
}

function Panel({ title, children }) {
  return (
    <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
      <h2 className="text-[15px] font-bold">{title}</h2>
      {children}
    </section>
  );
}

function Snapshot({ scan }) {
  const [broken, setBroken] = useState(false);
  if (!scan.screenshotFile) return <p className="mt-3 text-[13px] text-muted">No screenshot was saved for this scan.</p>;
  if (broken) {
    return (
      <p className="mt-3 rounded-xl bg-page p-3 text-[13px] text-muted">
        The screenshot file is missing on the server. Screenshots are stored in <code>server/uploads/screenshots</code>; if that
        folder was not copied when you moved the project, run a new scan to get a fresh image.
      </p>
    );
  }
  const src = `/api/screenshots/${scan.screenshotFile}`;
  return (
    <a href={src} target="_blank" rel="noreferrer" className="mt-3 block">
      <span className="block max-h-[360px] overflow-y-auto rounded-xl border border-line">
        <img src={src} alt={`Screenshot of ${scan.scannedUrl}`} onError={() => setBroken(true)} className="block w-full" />
      </span>
      <span className="mt-1 block text-[12px] text-muted">Click to open the full image</span>
    </a>
  );
}

function Detail({ label, children }) {
  return (
    <div className="mt-3">
      <dt className="text-[11px] font-bold uppercase tracking-widest text-muted">{label}</dt>
      <dd className="mt-0.5 break-words text-[13px]">{children}</dd>
    </div>
  );
}

export default function ScanReport() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [scan, setScan] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [findingsError, setFindingsError] = useState('');
  const [activeTab, setActiveTab] = useState('findings'); // 'findings' | 'defects'
  const [retesting, setRetesting] = useState(false);
  const [retestError, setRetestError] = useState('');
  const [activePin, setActivePin] = useState(null);
  const [focusedFindingId, setFocusedFindingId] = useState(null);
  const [showVpatModal, setShowVpatModal] = useState(false);
  const [showCiCdModal, setShowCiCdModal] = useState(false);
  const [compareTo, setCompareTo] = useState('');

  const handleJumpToFinding = (findingId) => {
    setActiveTab('findings');
    setFocusedFindingId(findingId);
    setTimeout(() => {
      document.getElementById(`finding-${findingId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  };

  const fetchFindings = async (targetCompareId = compareTo) => {
    setFindingsError('');
    try {
      const f = await api.get(`/scans/${id}/findings`, {
        params: targetCompareId ? { compareTo: targetCompareId } : undefined,
      });
      setData(f.data);
    } catch (fErr) {
      console.error('Failed to load findings', fErr);
      setFindingsError(
        fErr.response?.data?.error ||
        'Could not load findings for this scan. Make sure the database is running and run "npx prisma db push" in the server directory.'
      );
    }
  };

  useEffect(() => {
    let cancelled = false;
    let timer;
    const load = async () => {
      try {
        const res = await api.get(`/scans/${id}`);
        if (cancelled) return;
        setScan(res.data.scan);
        setError('');
        if (ACTIVE_STATUSES.includes(res.data.scan.status)) {
          timer = setTimeout(load, 2000);
        } else if (res.data.scan.status !== 'FAILED') {
          try {
            const f = await api.get(`/scans/${id}/findings`);
            if (!cancelled) setData(f.data);
          } catch (fErr) {
            console.error('Failed to load findings', fErr);
            if (!cancelled) {
              setFindingsError(
                fErr.response?.data?.error ||
                'Could not load findings for this scan. Make sure your database is running and run "npx prisma db push" in the server directory.'
              );
            }
          }
        }
      } catch (err) {
        if (!cancelled) setError(err.response?.status === 404 ? 'Scan not found' : 'Could not load this scan');
      }
    };
    load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [id]);

  const handleRetest = async () => {
    if (!scan) return;
    setRetesting(true);
    setRetestError('');
    try {
      const res = await api.post(`/projects/${scan.projectId}/scans`, {
        permissionConfirmed: true,
      });
      navigate(`/scans/${res.data.scan.id}`);
    } catch (err) {
      setRetestError(err.response?.data?.error || 'Failed to start retest scan.');
    } finally {
      setRetesting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (!scan) {
    return (
      <AppLayout title="Scan report">
        {error ? <p role="alert" className={alertBox}>{error}</p> : <p className="text-muted">Loading...</p>}
        <Link to="/dashboard" className="mt-4 inline-block font-semibold underline">Back to dashboard</Link>
      </AppLayout>
    );
  }

  const result = scan.result;
  const axe = result?.axe;
  const findings = data?.findings || [];
  const summary = data?.summary;
  const elements = findings.reduce((n, f) => n + (f.nodeCount || 0), 0);
  const active = ACTIVE_STATUSES.includes(scan.status);
  const done = scan.status === 'COMPLETED' || scan.status === 'COMPLETED_WITH_WARNINGS';
  const durations = Object.entries(scan.stageDurations || {});
  const health = calculateHealthScore(findings, axe);
  const defectsCount = getDefects(scan.projectId).length;

  const priorityData = [...PRIORITY_ORDER, 'NONE']
    .map((k) => ({ name: k === 'NONE' ? 'Not prioritised' : PRIORITY_LABELS[k], value: summary?.byPriority?.[k] || 0, color: PRIORITY_COLORS[k] }))
    .filter((d) => d.value > 0 || d.name !== 'Not prioritised');
  const impactData = Object.keys(IMPACT_LABELS).map((k) => ({ name: IMPACT_LABELS[k], value: summary?.byScannerImpact?.[k] || 0, color: IMPACT_COLORS[k] }));
  const principleData = principleCounts(findings).map((d) => ({ name: d.name, value: d.count, color: 'var(--color-forest)' }));
  const outcomeData = axe
    ? [
        { name: 'Passed', value: axe.passed, color: OUTCOME_COLORS.Passed },
        { name: 'Violated', value: axe.violated, color: OUTCOME_COLORS.Violated },
        { name: 'Needs review', value: axe.needsReview, color: OUTCOME_COLORS['Needs review'] },
        { name: 'Not applicable', value: axe.notApplicable, color: OUTCOME_COLORS['Not applicable'] },
      ]
    : null;

  return (
    <AppLayout title="Scan report">
      <div className="flex flex-wrap items-center justify-between gap-3 text-muted">
        <p>
          {user?.role === 'ADMIN' ? (
            <>
              <Link to="/admin/scans" className="underline">All Scans</Link> / Scan #{scan.id}
            </>
          ) : (
            <>
              <Link to="/dashboard" className="underline">My Projects</Link> /{' '}
              <Link to={`/projects/${scan.projectId}`} className="underline">Project</Link> / Scan #{scan.id}
            </>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={() => setShowVpatModal(true)}
            className="flex items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-bold text-ink shadow-xs hover:bg-page transition-colors"
          >
            <span>VPAT Statement</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCiCdModal(true)}
            className="flex items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-bold text-ink shadow-xs hover:bg-page transition-colors"
          >
            <span>CI/CD &amp; CLI</span>
          </button>
          <button
            type="button"
            disabled={!done || !data}
            onClick={() => downloadScanPdf(scan, data)}
            className="flex items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-bold text-ink shadow-xs hover:bg-page transition-colors disabled:opacity-50"
          >
            <span>Download PDF Report</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-bold text-ink shadow-xs hover:bg-page transition-colors"
          >
            <span>Print View</span>
          </button>
          <button
            type="button"
            disabled={retesting || active}
            onClick={handleRetest}
            className="flex items-center gap-1.5 rounded-full bg-forest px-4 py-1.5 text-xs font-bold text-[var(--color-btn-fg)] shadow-xs hover:bg-forest-mid transition-colors disabled:opacity-50"
          >
            <span>{retesting ? 'Initiating Retest...' : 'Run Retest'}</span>
          </button>
        </div>
      </div>

      {retestError && <p role="alert" className={`${alertBox} mt-3`}>{retestError}</p>}

      {/* Hero Section with Digital Health Score Dial */}
      <section className="mt-4 overflow-hidden rounded-3xl border border-sage-line bg-[var(--color-panel-dark)] p-6 text-[var(--color-panel-dark-fg)] shadow-lg md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="min-w-0 max-w-2xl">
            <p className="text-[12px] font-bold uppercase tracking-widest text-white/60">Accessibility &amp; QA Report</p>
            <h1 className="mt-1 break-all text-2xl font-bold md:text-3xl">{scan.scannedUrl}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-white/75">
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadge(scan.status)}`}>{STATUS_LABELS[scan.status]}</span>
              Scan #{scan.id} · {new Date(scan.createdAt).toLocaleString()}
              {axe && ` · axe-core ${axe.version}`}
            </p>
          </div>

          {/* Accessibility Health Score Digital Gauge Widget */}
          {done && (
            <div className="flex items-center gap-4 rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur-md">
              <div className="relative flex h-20 w-20 items-center justify-center rounded-full border-4 border-white/20 bg-white/5">
                <span className="text-2xl font-black text-white">{health.score}%</span>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-white/70">Health Score</p>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="inline-block rounded-md bg-white/20 px-2 py-0.5 text-sm font-bold text-white">
                    Grade {health.grade}
                  </span>
                  <span className="text-xs font-semibold text-white/90">{health.status}</span>
                </div>
                <p className="mt-1 text-[11px] text-white/60">Module 3 QA Benchmark</p>
              </div>
            </div>
          )}
        </div>

        {done && summary && (
          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi label="Issues found" value={summary.total} note={`${elements} element${elements === 1 ? '' : 's'} affected`} />
            <Kpi label="High priority" value={summary.byPriority?.HIGH || 0} note="Fix these first" />
            <Kpi label="Rules passed" value={axe ? `${axe.passed}/${axe.rulesRun}` : '–'} note="of the selected rules" />
            <Kpi label="Needs a human look" value={axe ? axe.needsReview : '–'} note="axe could not decide" />
          </div>
        )}
      </section>

      {error && <p role="alert" className={`${alertBox} mt-4`}>{error}</p>}

      {active && (
        <p role="status" className="mt-5 rounded-2xl border border-line bg-white p-5 text-[15px] font-semibold shadow-sm">
          {STATUS_LABELS[scan.status]}... this page updates by itself.
        </p>
      )}
      {scan.status === 'FAILED' && <p role="alert" className={`${alertBox} mt-5`}>{scan.errorMessage}</p>}

      {done && (
        <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-5">
            <ScanWarnings warnings={scan.warnings} />

            {/* Research & Engineering Suite Tab Switcher */}
            <div className="flex flex-wrap items-center gap-2 border-b border-line pb-2 print:hidden" role="tablist" aria-label="Scan Report Navigation">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'findings'}
                onClick={() => setActiveTab('findings')}
                className={`rounded-full px-3.5 py-2 text-xs font-bold transition-all ${
                  activeTab === 'findings'
                    ? 'bg-forest text-[var(--color-btn-fg)] shadow-xs'
                    : 'border border-line bg-ivory text-muted hover:text-ink'
                }`}
              >
                Findings ({summary?.total || 0})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'overview'}
                onClick={() => setActiveTab('overview')}
                className={`rounded-full px-3.5 py-2 text-xs font-bold transition-all ${
                  activeTab === 'overview'
                    ? 'bg-forest text-[var(--color-btn-fg)] shadow-xs'
                    : 'border border-line bg-ivory text-muted hover:text-ink'
                }`}
              >
                Charts &amp; Compare
              </button>
              {[
                ['focus', 'Focus Flow'],
                ['cognitive', 'Cognitive Lab'],
                ['sandbox', 'Fix Sandbox'],
                ['touch', 'Touch Targets'],
                ['risk', 'Legal Risk'],
                ['debt', 'Debt Clock'],
                ['at', 'Screen Readers'],
                ['workbench', 'QA Workbench'],
                ['multilingual', 'Bangla & Multilingual'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === key}
                  onClick={() => setActiveTab(key)}
                  className={`rounded-full px-3.5 py-2 text-xs font-bold transition-all ${
                    activeTab === key
                      ? 'bg-forest text-[var(--color-btn-fg)] shadow-xs'
                      : 'border border-line bg-ivory text-muted hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'defects'}
                onClick={() => setActiveTab('defects')}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-all ${
                  activeTab === 'defects'
                    ? 'bg-forest text-[var(--color-btn-fg)] shadow-xs'
                    : 'border border-line bg-ivory text-muted hover:text-ink'
                }`}
              >
                <span>QA Defects</span>
                {defectsCount > 0 && (
                  <span className="rounded-full bg-brand/20 px-1.5 py-0.2 text-[10px] font-black text-brand">
                    {defectsCount}
                  </span>
                )}
              </button>
            </div>

            {activeTab === 'overview' ? (
              <div className="space-y-5">
                {data && (
                  <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-[15px] font-bold">Scan Comparison</h2>
                        <p className="text-xs text-muted">Compare this scan rule-by-rule against another scan of the same project.</p>
                      </div>
                      {data.comparableScans?.length > 0 && (
                        <label className="flex items-center gap-2 text-xs font-semibold text-muted">
                          <span>Baseline scan:</span>
                          <select
                            aria-label="Compare against scan"
                            value={compareTo || String(data.comparison?.previousScanId || '')}
                            onChange={(e) => {
                              const nextId = e.target.value;
                              setCompareTo(nextId);
                              fetchFindings(nextId);
                            }}
                            className="rounded-lg border border-line bg-ivory px-2.5 py-1.5 text-xs font-semibold text-ink focus:border-forest focus:outline-none"
                          >
                            {data.comparableScans.map((s) => (
                              <option key={s.id} value={String(s.id)}>
                                Scan #{s.id} ({new Date(s.createdAt).toLocaleDateString()})
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                    </div>

                    {data.comparison ? (
                      <div className="mt-4 space-y-3">
                        <p className="text-sm text-ink">
                          Compared against{' '}
                          <Link to={`/scans/${data.comparison.previousScanId}`} className="font-semibold underline">
                            Scan #{data.comparison.previousScanId}
                          </Link>
                          .
                        </p>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                          <div className="rounded-xl border border-line bg-ivory px-3 py-2.5">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Resolved</p>
                            <p className="mt-0.5 text-xl font-bold text-good">{data.comparison.resolved?.length || 0}</p>
                          </div>
                          <div className="rounded-xl border border-line bg-ivory px-3 py-2.5">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Improved</p>
                            <p className="mt-0.5 text-xl font-bold text-good">{data.comparison.improved || 0}</p>
                          </div>
                          <div className="rounded-xl border border-line bg-ivory px-3 py-2.5">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">New</p>
                            <p className="mt-0.5 text-xl font-bold text-brand">{data.comparison.new || 0}</p>
                          </div>
                          <div className="rounded-xl border border-line bg-ivory px-3 py-2.5">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Worse</p>
                            <p className="mt-0.5 text-xl font-bold text-danger">{data.comparison.worse || 0}</p>
                          </div>
                          <div className="rounded-xl border border-line bg-ivory px-3 py-2.5">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Unchanged</p>
                            <p className="mt-0.5 text-xl font-bold text-ink">{data.comparison.same || 0}</p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-3 text-sm text-muted">
                        Only one completed scan exists for this project so far. Run another scan to track regressions and resolved issues.
                      </p>
                    )}
                  </section>
                )}

                {summary && (
                  <div className="grid gap-4 lg:grid-cols-3">
                    <ChartCard title="By priority" subtitle="ML prediction">
                      <Donut data={priorityData} centerValue={summary.total || 0} centerLabel="issues" />
                    </ChartCard>
                    <ChartCard title="By scanner impact" subtitle="axe-core severity">
                      <HBars data={impactData} />
                    </ChartCard>
                    <ChartCard title="By WCAG principle" subtitle="Rules grouped by POUR">
                      <HBars data={principleData} />
                    </ChartCard>
                  </div>
                )}
              </div>
            ) : activeTab === 'findings' ? (
              <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-bold">Findings &amp; Remediation</h2>
                  {activePin && (
                    <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-bold text-brand">
                      Focusing on Violation #{activePin}
                    </span>
                  )}
                </div>
                {findingsError ? (
                  <div role="alert" className={`${alertBox} p-4`}>
                    <p className="font-bold">{findingsError}</p>
                    <button
                      type="button"
                      onClick={() => fetchFindings()}
                      className="mt-2 rounded-full border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-4 py-1.5 text-xs font-bold text-[var(--color-danger-fg)] shadow-xs transition-colors hover:brightness-95"
                    >
                      Retry loading findings
                    </button>
                  </div>
                ) : data ? (
                  <FindingsView
                    data={data}
                    projectId={scan.projectId}
                    scannedUrl={scan.scannedUrl || ''}
                    focusedFindingId={focusedFindingId}
                  />
                ) : (
                  <div className="flex items-center gap-2 p-6 text-muted">
                    <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />
                    <span>Loading findings and remediation recommendations...</span>
                  </div>
                )}
              </section>
            ) : activeTab === 'focus' ? (
              <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                <FocusFlowVisualizer scan={scan} findings={findings} />
              </section>
            ) : activeTab === 'cognitive' ? (
              <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                <CognitiveAccessibilityWidget scan={scan} />
              </section>
            ) : activeTab === 'sandbox' ? (
              <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                <RemediationSandbox findings={findings} />
              </section>
            ) : activeTab === 'touch' ? (
              <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                <TouchTargetAuditor scan={scan} findings={findings} />
              </section>
            ) : activeTab === 'risk' ? (
              <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                <LegalRiskAnalyzer findings={findings} />
              </section>
            ) : activeTab === 'debt' ? (
              <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                <AccessibilityDebtWidget findings={findings} />
              </section>
            ) : activeTab === 'at' ? (
              <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                <ATCompatibilityMatrix findings={findings} />
              </section>
            ) : activeTab === 'workbench' ? (
              <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                <TesterWorkbench scan={scan} findings={findings} />
              </section>
            ) : activeTab === 'multilingual' ? (
              <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                <MultilingualAuditWidget scan={scan} findings={findings} />
              </section>
            ) : (
              <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
                <DefectTracker projectId={scan.projectId} standalone={false} targetUrl={scan.scannedUrl || null} />
              </section>
            )}
          </div>

          <aside aria-label="Page details" className="min-w-0 space-y-5 xl:sticky xl:top-5 xl:self-start">
            <Panel title="Page snapshot & Visual Violation Map">
              <VisualViolationOverlay
                scan={scan}
                findings={findings}
                activePin={activePin}
                onSelectPin={(pinNum) => setActivePin(pinNum)}
                onJumpToFinding={handleJumpToFinding}
              />
            </Panel>

            <ContrastCheckerTool />

            {outcomeData && (
              <ChartCard title="Rule outcomes" subtitle={`${axe.rulesRun} selected rules checked`}>
                <Donut data={outcomeData} centerValue={axe.rulesRun} centerLabel="rules" />
              </ChartCard>
            )}

            {result && (
              <Panel title="Page details">
                <dl>
                  <Detail label="Title">{result.title || '(none)'}</Detail>
                  <Detail label="Language">{result.language || 'not set'}</Detail>
                  <Detail label="Description">{result.description || 'not set'}</Detail>
                  {scan.finalUrl && <Detail label="Final URL">{scan.finalUrl}</Detail>}
                  <Detail label="Contents">
                    {result.counts.links} links · {result.counts.images} images · {result.counts.buttons} buttons ·{' '}
                    {result.counts.forms} forms · {result.counts.inputs} inputs
                  </Detail>
                </dl>
                {result.headings?.length > 0 && (
                  <>
                    <h3 className="mt-4 text-[11px] font-bold uppercase tracking-widest text-muted">Heading outline</h3>
                    <ul className="mt-1.5 space-y-0.5 text-[13px]">
                      {result.headings.slice(0, 10).map((h, i) => (
                        <li key={i} style={{ paddingLeft: (Number(h.level[1]) - 1) * 10 }}>
                          <code className="text-muted">{h.level}</code> {h.text}
                        </li>
                      ))}
                      {result.headings.length > 10 && <li className="text-muted">+ {result.headings.length - 10} more</li>}
                    </ul>
                  </>
                )}
              </Panel>
            )}

            {durations.length > 0 && (
              <Panel title="Where the time went">
                <ul className="mt-3 space-y-1.5 text-[13px]">
                  {durations.map(([k, ms]) => (
                    <li key={k} className="flex justify-between"><span className="capitalize text-muted">{k}</span><b>{(ms / 1000).toFixed(1)} s</b></li>
                  ))}
                </ul>
              </Panel>
            )}

            <Link to={`/projects/${scan.projectId}`} className={`${btnLight} w-full print:hidden`}>← Back to project</Link>
          </aside>
        </div>
      )}

      {/* Enterprise VPAT Conformance Modal */}
      {showVpatModal && (
        <VpatReportModal
          scan={scan}
          findings={findings}
          onClose={() => setShowVpatModal(false)}
        />
      )}

      {/* CI/CD & DevOps Integration Modal */}
      {showCiCdModal && (
        <CiCdIntegrationModal
          scan={scan}
          onClose={() => setShowCiCdModal(false)}
        />
      )}
    </AppLayout>
  );
}
