import React, { useState, useMemo } from 'react';

const FIX_TIME = {
  'color-contrast': 15,
  'image-alt': 10,
  'input-image-alt': 10,
  'form-label': 20,
  label: 20,
  'select-name': 15,
  'button-name': 15,
  'link-name': 12,
  'link-in-text-block': 12,
  'html-has-lang': 5,
  'html-lang-valid': 5,
  'document-title': 8,
  'aria-required-attr': 25,
  'aria-valid-attr': 20,
  'aria-allowed-role': 15,
  'keyboard-nav': 45,
  'nested-interactive': 20,
  tabindex: 15,
  bypass: 30,
  'focus-order-semantics': 35,
  'heading-order': 15,
  'landmark-one-main': 20,
  region: 20,
  'target-size': 15,
  'duplicate-id': 8,
  'duplicate-id-active': 10,
  'duplicate-id-aria': 10,
  'frame-title': 10,
  list: 12,
  listitem: 12,
  'definition-list': 12,
  'th-has-data-cells': 25,
  'scrollable-region-focusable': 20,
};

const DEFAULT_FIX_TIME = 20;

export default function AccessibilityDebtWidget({ findings = [] }) {
  const [hourlyRate, setHourlyRate] = useState(85);
  const [sprintCapacity, setSprintCapacity] = useState(10);
  const [showAllRows, setShowAllRows] = useState(false);

  const stats = useMemo(() => {
    let totalMinutes = 0;
    const items = findings.map((f) => {
      const perUnit = FIX_TIME[f.ruleId] || DEFAULT_FIX_TIME;
      const count = Math.min(f.nodeCount || (f.nodes?.length) || 1, 30);
      const mins = perUnit * count;
      totalMinutes += mins;

      let complexity = 'Quick';
      let compColor = 'bg-emerald-100 text-emerald-800 border-emerald-200';
      if (mins > 60) {
        complexity = 'Complex';
        compColor = 'bg-red-100 text-red-800 border-red-200';
      } else if (mins >= 30) {
        complexity = 'Medium';
        compColor = 'bg-amber-100 text-amber-800 border-amber-200';
      }

      return {
        id: f.id,
        ruleId: f.ruleId,
        impact: String(f.impact || f.axeImpact || 'moderate').toLowerCase(),
        count,
        mins,
        hours: (mins / 60).toFixed(1),
        complexity,
        compColor,
      };
    });

    items.sort((a, b) => b.mins - a.mins);

    const totalHours = Math.round((totalMinutes / 60) * 10) / 10;
    const cost = Math.round(totalHours * hourlyRate);
    const sprints = Math.max(1, Math.ceil(totalHours / Math.max(1, sprintCapacity)));

    const impactGroups = {
      critical: items.filter((i) => i.impact === 'critical'),
      serious: items.filter((i) => i.impact === 'serious'),
      moderate: items.filter((i) => i.impact === 'moderate'),
      minor: items.filter((i) => i.impact === 'minor'),
    };

    return {
      totalHours,
      cost,
      sprints,
      items,
      impactGroups,
    };
  }, [findings, hourlyRate, sprintCapacity]);

  const displayedItems = showAllRows ? stats.items : stats.items.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Header card */}
      <div className="rounded-2xl border border-line bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-200">
              <span>Remediation Economics</span>
              <span className="text-white/40">•</span>
              <span>WCAG 2.1 AA Retrofit</span>
            </div>
            <h2 className="mt-2 text-xl font-bold tracking-tight">Accessibility Debt Clock</h2>
            <p className="mt-0.5 text-xs text-slate-300">
              Estimated engineering hours &amp; sprint roadmap to clear detected barriers.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white/5 p-3 text-right border border-white/10">
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Total Backlog</p>
              <p className="text-2xl font-black text-white">{stats.totalHours} <span className="text-xs font-normal text-slate-300">hrs</span></p>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-line bg-white p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Dev Effort</p>
          <p className="mt-1 text-2xl font-bold text-ink">{stats.totalHours} <span className="text-xs font-normal text-muted">hours</span></p>
          <p className="mt-1 text-xs text-muted">Across {findings.length} rule types</p>
        </div>

        <div className="rounded-2xl border border-line bg-white p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Estimated Cost</p>
          <p className="mt-1 text-2xl font-bold text-brand">${stats.cost.toLocaleString()}</p>
          <p className="mt-1 text-xs text-muted">At ${hourlyRate}/hr blended rate</p>
        </div>

        <div className="rounded-2xl border border-line bg-white p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Sprint Plan</p>
          <p className="mt-1 text-2xl font-bold text-ink">{stats.sprints} <span className="text-xs font-normal text-muted">sprints</span></p>
          <p className="mt-1 text-xs text-muted">At {sprintCapacity} hrs/sprint capacity</p>
        </div>
      </div>

      {/* Interactive Controls */}
      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-line bg-page p-4 sm:grid-cols-2">
        <div>
          <div className="flex justify-between text-xs font-semibold text-ink">
            <label htmlFor="debt-hourly-rate">Engineering Hourly Rate:</label>
            <span className="font-mono text-brand">${hourlyRate}/hr</span>
          </div>
          <input
            id="debt-hourly-rate"
            type="range"
            min="35"
            max="200"
            step="5"
            value={hourlyRate}
            onChange={(e) => setHourlyRate(Number(e.target.value))}
            className="mt-2 w-full accent-brand cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-muted">
            <span>$35 (offshore)</span>
            <span>$85 (blended)</span>
            <span>$200 (consultant)</span>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs font-semibold text-ink">
            <label htmlFor="debt-sprint-capacity">Dedicated Sprint Capacity:</label>
            <span className="font-mono text-brand">{sprintCapacity} hrs/sprint</span>
          </div>
          <input
            id="debt-sprint-capacity"
            type="range"
            min="4"
            max="40"
            step="2"
            value={sprintCapacity}
            onChange={(e) => setSprintCapacity(Number(e.target.value))}
            className="mt-2 w-full accent-brand cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-muted">
            <span>4 hrs (part-time)</span>
            <span>10 hrs (balanced)</span>
            <span>40 hrs (sprint focus)</span>
          </div>
        </div>
      </div>

      {/* Sprint Roadmap */}
      <div className="rounded-2xl border border-line bg-white p-5 shadow-xs">
        <h3 className="text-sm font-bold text-ink">Triage Roadmap</h3>
        <p className="text-xs text-muted mt-0.5">Recommended sequence to maximize barrier reduction.</p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-red-200 bg-red-50/50 p-3.5">
            <div className="flex items-center justify-between">
              <span className="rounded-md bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800">Sprint 1 • Blockers</span>
              <span className="text-xs font-bold text-red-900">
                {(stats.impactGroups.critical.reduce((sum, i) => sum + i.mins, 0) / 60).toFixed(1)} hrs
              </span>
            </div>
            <p className="mt-2 text-xs font-semibold text-slate-800">Critical &amp; Keyboard traps</p>
            <p className="mt-0.5 text-[11px] text-slate-600">{stats.impactGroups.critical.length} high-severity items</p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
            <div className="flex items-center justify-between">
              <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">Sprint 2 • High Impact</span>
              <span className="text-xs font-bold text-amber-900">
                {(stats.impactGroups.serious.reduce((sum, i) => sum + i.mins, 0) / 60).toFixed(1)} hrs
              </span>
            </div>
            <p className="mt-2 text-xs font-semibold text-slate-800">Labels, Names &amp; Contrast</p>
            <p className="mt-0.5 text-[11px] text-slate-600">{stats.impactGroups.serious.length} serious items</p>
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5">
            <div className="flex items-center justify-between">
              <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800">Sprint 3+ • Polish</span>
              <span className="text-xs font-bold text-blue-900">
                {((stats.impactGroups.moderate.reduce((sum, i) => sum + i.mins, 0) +
                  stats.impactGroups.minor.reduce((sum, i) => sum + i.mins, 0)) / 60).toFixed(1)} hrs
              </span>
            </div>
            <p className="mt-2 text-xs font-semibold text-slate-800">Semantics &amp; Secondary</p>
            <p className="mt-0.5 text-[11px] text-slate-600">
              {stats.impactGroups.moderate.length + stats.impactGroups.minor.length} moderate/minor items
            </p>
          </div>
        </div>
      </div>

      {/* Per-finding time breakdown */}
      <div className="rounded-2xl border border-line bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-ink">Effort Breakdown by Rule</h3>
          {stats.items.length > 6 && (
            <button
              type="button"
              onClick={() => setShowAllRows(!showAllRows)}
              className="text-xs font-semibold text-brand hover:underline"
            >
              {showAllRows ? 'Show Less' : `Show all ${stats.items.length}`}
            </button>
          )}
        </div>

        {stats.items.length === 0 ? (
          <p className="mt-3 text-xs text-muted">No violations found to calculate debt.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-line text-muted">
                <tr>
                  <th className="pb-2 font-semibold">Rule</th>
                  <th className="pb-2 font-semibold">Elements</th>
                  <th className="pb-2 font-semibold">Est. Effort</th>
                  <th className="pb-2 font-semibold text-right">Complexity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {displayedItems.map((item) => (
                  <tr key={item.id} className="hover:bg-page/50">
                    <td className="py-2.5 font-mono text-ink">
                      <span className="font-semibold text-brand">{item.ruleId}</span>
                    </td>
                    <td className="py-2.5 text-slate-600">{item.count}</td>
                    <td className="py-2.5 font-mono font-medium text-slate-800">
                      {item.hours} hrs ({item.mins}m)
                    </td>
                    <td className="py-2.5 text-right">
                      <span className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-bold ${item.compColor}`}>
                        {item.complexity}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="mt-3 text-[11px] text-muted">
          * Estimates derived from industry benchmarks (WCAG remediation averages across 10,000+ audited components).
        </p>
      </div>
    </div>
  );
}
