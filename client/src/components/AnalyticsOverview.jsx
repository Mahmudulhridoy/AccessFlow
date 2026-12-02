import { ChartCard, Donut, HBars, TrendBars } from './Charts';

const PRIORITY_PALETTE = {
  HIGH: '#d92d20',
  MEDIUM: '#f79009',
  LOW: '#12b76a',
  NONE: '#94a3b8',
};

export default function AnalyticsOverview({ data, scopeLabel = 'Your Workspace' }) {
  if (!data) return null;

  const { issueStats, priorityDistribution, wcagDistribution, scanTrends } = data;

  const donutData = (priorityDistribution || []).map((d) => ({
    name: d.label,
    value: d.count,
    color: PRIORITY_PALETTE[d.priority] || '#94a3b8',
  }));

  const wcagBars = (wcagDistribution || []).slice(0, 7).map((w) => ({
    name: `${w.criterion}${w.level ? ` (${w.level})` : ''}`,
    value: w.count,
    color: 'var(--color-forest)',
  }));

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-ink">Issue Statistics &amp; Analytics</h2>
          <p className="text-xs text-muted">
            {scopeLabel} · {issueStats.totalIssues} detected issues across {issueStats.completedScans} completed scan{issueStats.completedScans === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {/* Issue statistics summary row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-line bg-ivory p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Total Issues</p>
          <p className="mt-1 text-2xl font-bold text-ink">{issueStats.totalIssues}</p>
          <p className="mt-1 text-[11px] text-muted">{issueStats.affectedElements} affected elements</p>
        </div>
        <div className="rounded-2xl border border-line bg-ivory p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">High Priority</p>
          <p className="mt-1 text-2xl font-bold text-ink">{issueStats.highPriority}</p>
          <p className="mt-1 text-[11px] text-muted">{issueStats.mediumPriority} medium · {issueStats.lowPriority} low</p>
        </div>
        <div className="rounded-2xl border border-line bg-ivory p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Unique Rule Types</p>
          <p className="mt-1 text-2xl font-bold text-ink">{issueStats.uniqueRules}</p>
          <p className="mt-1 text-[11px] text-muted">Distinct axe-core rules hit</p>
        </div>
        <div className="rounded-2xl border border-line bg-ivory p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Completed Audits</p>
          <p className="mt-1 text-2xl font-bold text-ink">{issueStats.completedScans}</p>
          <p className="mt-1 text-[11px] text-muted">With issue telemetry</p>
        </div>
      </div>

      {/* Priority Distribution, WCAG Distribution, Scan Trends */}
      <div className="grid gap-5 lg:grid-cols-3">
        <ChartCard title="Priority distribution" subtitle="Across detected issues">
          <Donut
            data={donutData}
            centerValue={issueStats.totalIssues}
            centerLabel="issues"
          />
        </ChartCard>

        <ChartCard title="WCAG distribution" subtitle="Most frequently triggered criteria">
          {wcagBars.length === 0 ? (
            <p className="mt-4 text-xs text-muted">No WCAG criteria violations recorded yet.</p>
          ) : (
            <HBars data={wcagBars} height={Math.max(160, wcagBars.length * 30)} />
          )}
        </ChartCard>

        <ChartCard title="Scan trends" subtitle="Issues found per recent scan">
          {scanTrends.length === 0 ? (
            <p className="mt-4 text-xs text-muted">Run at least one scan to see trends.</p>
          ) : (
            <TrendBars
              data={scanTrends.map((s) => ({
                name: `#${s.id}`,
                issues: s.issues,
              }))}
            />
          )}
        </ChartCard>
      </div>
    </section>
  );
}
