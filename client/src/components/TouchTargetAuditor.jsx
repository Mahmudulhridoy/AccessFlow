import React, { useState } from 'react';

export default function TouchTargetAuditor({ scan, findings = [] }) {
  const [targetStandard, setTargetStandard] = useState('AA'); // 'AA' (24px) | 'AAA' (44px)
  const result = scan?.result || {};
  const counts = result.counts || {};

  const totalInteractive = (counts.buttons || 0) + (counts.links || 0) + (counts.inputs || 0);

  // Findings related to touch, buttons, links, or click targets
  const targetViolations = findings.filter((f) =>
    ['target-size', 'button-name', 'link-name', 'nested-interactive'].includes(f.ruleId)
  );

  const targetSizeRequired = targetStandard === 'AA' ? 24 : 44;
  const complianceRate = totalInteractive > 0
    ? Math.max(0, Math.round(((totalInteractive - targetViolations.length) / totalInteractive) * 100))
    : 100;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-2xl border border-line bg-gradient-to-r from-page via-white to-page p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800">
                Motor &amp; Mobility Ergonomics
              </span>
              <span className="text-xs text-muted">WCAG 2.2 Criteria 2.5.8 &amp; Fitts&apos;s Law</span>
            </div>
            <h3 className="mt-1 text-xl font-bold text-ink">
              Touch Target Size &amp; Motor Impedance Auditor
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              Interactive boundary audit per WCAG 2.5.8 / 2.5.5 and Fitts&apos;s Law.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-muted">Standard:</span>
            <button
              type="button"
              onClick={() => setTargetStandard('AA')}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                targetStandard === 'AA' ? 'bg-forest text-[var(--color-btn-fg)] shadow-xs' : 'border border-line bg-white text-ink hover:bg-page'
              }`}
            >
              WCAG 2.5.8 (24x24 px AA)
            </button>
            <button
              type="button"
              onClick={() => setTargetStandard('AAA')}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                targetStandard === 'AAA' ? 'bg-forest text-[var(--color-btn-fg)] shadow-xs' : 'border border-line bg-white text-ink hover:bg-page'
              }`}
            >
              WCAG 2.5.5 (44x44 px AAA)
            </button>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-line bg-white p-3.5 text-center shadow-xs">
            <p className="text-[11px] font-bold uppercase text-muted">Total Touch Targets</p>
            <p className="text-3xl font-black text-ink">{totalInteractive}</p>
          </div>

          <div className="rounded-xl border border-line bg-white p-3.5 text-center shadow-xs">
            <p className="text-[11px] font-bold uppercase text-muted">Required Target Size</p>
            <p className="text-2xl font-black text-brand mt-1">{targetSizeRequired} &times; {targetSizeRequired}px</p>
          </div>

          <div className="rounded-xl border border-line bg-white p-3.5 text-center shadow-xs">
            <p className="text-[11px] font-bold uppercase text-muted">Motor Compliance Rate</p>
            <p className="text-3xl font-black text-ink">{complianceRate}%</p>
            <span className={`inline-block mt-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
              complianceRate >= 90 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
            }`}>
              {complianceRate >= 90 ? 'Ergonomic' : 'Crowded Targets'}
            </span>
          </div>

          <div className="rounded-xl border border-line bg-white p-3.5 text-center shadow-xs">
            <p className="text-[11px] font-bold uppercase text-muted">Target Boundary Violations</p>
            <p className="text-3xl font-black text-red-700">{targetViolations.length}</p>
            <p className="text-[10px] text-muted mt-1">Requires enlarged hitboxes</p>
          </div>
        </div>
      </div>

      {/* Interactive Target Visualizer Preview */}
      <div className="rounded-3xl border border-line bg-white p-6 shadow-xs">
        <h4 className="text-sm font-bold text-ink flex items-center justify-between">
          <span>Target Dimension Simulator</span>
          <span className="text-xs text-muted">Physical Hitbox Preview</span>
        </h4>

        <div className="mt-4 grid gap-6 sm:grid-cols-2">
          {/* 24px Demo */}
          <div className="rounded-2xl border border-line bg-page p-5 text-center">
            <span className="text-xs font-bold text-slate-700">WCAG 2.5.8 Minimum (24x24 px)</span>
            <div className="mt-4 flex justify-center">
              <div className="relative flex h-12 w-12 items-center justify-center rounded-xl bg-slate-200 ring-1 ring-slate-300">
                <div
                  className="flex items-center justify-center rounded-lg bg-brand text-[10px] font-bold text-[var(--color-btn-fg)] shadow-xs"
                  style={{ width: '24px', height: '24px' }}
                >
                  24
                </div>
              </div>
            </div>
            <p className="mt-3 text-[11px] text-muted">
              Minimum acceptable mobile target bounding box for Level AA conformance.
            </p>
          </div>

          {/* 44px Demo */}
          <div className="rounded-2xl border border-line bg-page p-5 text-center">
            <span className="text-xs font-bold text-slate-700">WCAG 2.5.5 Enhanced (44x44 px AAA)</span>
            <div className="mt-4 flex justify-center">
              <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 ring-2 ring-emerald-300">
                <div
                  className="flex items-center justify-center rounded-xl bg-emerald-800 text-xs font-bold text-white shadow-xs"
                  style={{ width: '44px', height: '44px' }}
                >
                  44
                </div>
              </div>
            </div>
            <p className="mt-3 text-[11px] text-muted">
              Optimal target sizing for tremor compensation and single-hand thumb reach.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
