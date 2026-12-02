import React, { useMemo } from 'react';

// ─── Risk calculation constants ───────────────────────────────────────────────
const BASE_RISK = {
  'color-contrast': 18,
  'keyboard-nav': 20,
  'image-alt': 15,
  'input-image-alt': 15,
  'form-label': 17,
  label: 17,
  'select-name': 15,
  'link-name': 14,
  'button-name': 14,
  'html-has-lang': 10,
  'html-lang-valid': 10,
  'document-title': 10,
  'aria-required-attr': 12,
  'aria-valid-attr': 12,
  'aria-allowed-role': 10,
  'focus-order-semantics': 16,
  'heading-order': 10,
  'landmark-one-main': 12,
  region: 10,
  'nested-interactive': 14,
  tabindex: 14,
  'target-size': 12,
  bypass: 12,
};
const DEFAULT_BASE_RISK = 8;

const SEVERITY_WEIGHT = {
  critical: 2.0,
  serious: 1.5,
  moderate: 1.0,
  minor: 0.5,
};

function normImpact(finding) {
  return String(finding?.impact || finding?.axeImpact || 'moderate').toLowerCase();
}

// ─── Legal frameworks ─────────────────────────────────────────────────────────
const LEGAL_FRAMEWORKS = [
  {
    law: 'ADA Title III',
    jurisdiction: 'USA',
    appliesTo: 'Commercial websites',
    penalty: 'Injunction + attorney fees',
  },
  {
    law: 'Section 508',
    jurisdiction: 'USA',
    appliesTo: 'Federal agencies & contractors',
    penalty: 'Contract loss',
  },
  {
    law: 'European Accessibility Act (EAA)',
    jurisdiction: 'EU',
    appliesTo: 'Products & services',
    penalty: 'Up to €500k fine',
  },
  {
    law: 'AODA',
    jurisdiction: 'Canada (Ontario)',
    appliesTo: 'Most organizations',
    penalty: 'Up to CA$100k/day',
  },
  {
    law: 'EN 301 549',
    jurisdiction: 'EU',
    appliesTo: 'ICT procurement',
    penalty: 'Public tender rejection',
  },
];

// ─── High-risk rules ──────────────────────────────────────────────────────────
const HIGH_RISK_RULES = new Set([
  'color-contrast',
  'keyboard-nav',
  'image-alt',
  'input-image-alt',
  'form-label',
  'label',
  'select-name',
  'link-name',
  'button-name',
  'bypass',
  'focus-order-semantics',
  'nested-interactive',
  'landmark-one-main',
  'heading-order',
  'html-has-lang',
]);

const LAWSUIT_TRIGGER_RULES = new Set([
  'color-contrast',
  'keyboard-nav',
  'image-alt',
  'input-image-alt',
  'form-label',
  'label',
  'link-name',
  'button-name',
]);

// Case citations mapped to rule IDs
const CASE_CITATIONS = {
  'color-contrast': "Beyoncé.com (2019), Domino's Pizza (2019)",
  'keyboard-nav': "Domino's Pizza (2019), Harvard Univ. (2015)",
  'image-alt': "Netflix (2012), Target (2008)",
  'form-label': "Winn-Dixie (2017), Rite Aid (2017)",
  label: "Winn-Dixie (2017), Rite Aid (2017)",
  'link-name': "Target (2008), Winn-Dixie (2017)",
  'button-name': "Domino's Pizza (2019)",
  bypass: "Harvard Univ. (2015)",
  'focus-order-semantics': "Domino's Pizza (2019)",
  'landmark-one-main': "ADA Title III / WCAG 2.1 Landmarks",
  'heading-order': "National Federation of the Blind Settlements",
};

// ─── Helper: compute risk score ───────────────────────────────────────────────
function computeRisk(findings) {
  let raw = 0;
  let totalNodes = 0;

  findings.forEach((f) => {
    const nodeCount = f.nodeCount || f.nodes?.length || 1;
    totalNodes += nodeCount;
    const base = BASE_RISK[f.ruleId] ?? DEFAULT_BASE_RISK;
    const weight = SEVERITY_WEIGHT[normImpact(f)] ?? 1.0;
    raw += (base * Math.min(nodeCount, 10) * weight) / 10;
  });

  return { riskScore: Math.min(100, Math.round(raw)), totalNodes };
}

// ─── Gauge SVG ────────────────────────────────────────────────────────────────
function RiskGauge({ score }) {
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const color =
    score <= 30 ? '#22c55e' : score <= 60 ? '#f59e0b' : '#ef4444';

  const label =
    score <= 30
      ? 'LOW'
      : score <= 50
      ? 'MODERATE'
      : score <= 75
      ? 'HIGH'
      : 'CRITICAL';

  const badgeClass =
    score <= 30
      ? 'bg-green-900 text-green-300 border border-green-700'
      : score <= 50
      ? 'bg-amber-900 text-amber-300 border border-amber-700'
      : 'bg-red-900 text-red-300 border border-red-700';

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative w-44 h-44">
        <svg
          viewBox="0 0 160 160"
          className="w-full h-full -rotate-90"
          aria-hidden="true"
        >
          {/* Track */}
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="#1e293b"
            strokeWidth="14"
          />
          {/* Progress */}
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 1s ease, stroke 0.5s ease' }}
          />
        </svg>
        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-black text-white leading-none">{score}</span>
          <span className="text-xs text-slate-400 uppercase tracking-widest mt-1">/ 100</span>
        </div>
      </div>
      <span className={`text-sm font-bold px-4 py-1 rounded-full tracking-widest ${badgeClass}`}>
        {label} RISK
      </span>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function LegalRiskAnalyzer({ findings = [] }) {
  const { riskScore, totalNodes } = useMemo(() => computeRisk(findings), [findings]);

  const highRiskFindings = useMemo(
    () => findings.filter((f) => HIGH_RISK_RULES.has(f.ruleId)),
    [findings]
  );

  return (
    <div className="space-y-5 font-sans">
      {/* Header card */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-indigo-950 p-6 shadow-xl border border-slate-700">
        <div className="flex items-start gap-3">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-200">
              <span>Legal Exposure Model</span>
              <span className="text-white/40">•</span>
              <span>Regulatory Compliance</span>
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight mt-2">Legal Risk Analyzer</h2>
            <p className="text-slate-400 text-xs mt-0.5">
              ADA · Section 508 · EAA · AODA — exposure mapped to your scan
            </p>
          </div>
        </div>
      </div>

      {/* Section 1: Risk Score Gauge */}
      <div className="rounded-2xl bg-slate-800 border border-slate-700 p-6 shadow-md">
        <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-widest mb-5">
          1. Litigation Risk Score
        </h3>
        <div className="flex flex-col sm:flex-row items-center gap-8">
          <RiskGauge score={riskScore} />
          <div className="flex-1 space-y-3">
            <p className="text-slate-300 text-sm">
              Based on{' '}
              <span className="font-semibold text-white">{findings.length}</span>{' '}
              violation type{findings.length !== 1 ? 's' : ''} across{' '}
              <span className="font-semibold text-white">{totalNodes}</span> element
              {totalNodes !== 1 ? 's' : ''}
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { label: 'LOW', range: '0–30', color: 'bg-green-900 text-green-100 border-green-700' },
                { label: 'MODERATE', range: '31–50', color: 'bg-amber-900 text-amber-100 border-amber-700' },
                { label: 'HIGH', range: '51–75', color: 'bg-red-900 text-red-100 border-red-700' },
                { label: 'CRITICAL', range: '76–100', color: 'bg-red-950 text-red-100 border-red-800' },
              ].map(({ label, range, color }) => (
                <div
                  key={label}
                  className={`flex items-center justify-between px-3 py-1.5 rounded-lg border ${color}`}
                >
                  <span className="font-bold tracking-wide">{label}</span>
                  <span>{range}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Legal Framework Table */}
      <div className="rounded-2xl bg-slate-800 border border-slate-700 p-6 shadow-md">
        <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-widest mb-4">
          2. Legal Framework Reference
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-700">
                {['Law', 'Jurisdiction', 'Applies to', 'Penalty'].map((h) => (
                  <th
                    key={h}
                    className="pb-2 pr-4 text-xs font-semibold text-slate-300 uppercase tracking-wider whitespace-nowrap"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {LEGAL_FRAMEWORKS.map((row, i) => (
                <tr
                  key={row.law}
                  className={`border-b border-slate-700/50 ${
                    i % 2 === 0 ? 'bg-slate-800' : 'bg-slate-750'
                  }`}
                >
                  <td className="py-2.5 pr-4 font-semibold text-indigo-300 whitespace-nowrap">
                    {row.law}
                  </td>
                  <td className="py-2.5 pr-4 text-slate-300 whitespace-nowrap">{row.jurisdiction}</td>
                  <td className="py-2.5 pr-4 text-slate-400">{row.appliesTo}</td>
                  <td className="py-2.5 text-amber-300 whitespace-nowrap">{row.penalty}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 3: High-Risk Findings Panel */}
      <div className="rounded-2xl bg-slate-800 border border-slate-700 p-6 shadow-md">
        <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-widest mb-4">
          3. High-Risk Findings
        </h3>

        {highRiskFindings.length === 0 ? (
          <p className="text-slate-300 text-sm italic">
            No high-risk violations detected in this scan.
          </p>
        ) : (
          <div className="space-y-3">
            {highRiskFindings.map((f) => {
              const nodeCount = f.nodeCount || f.nodes?.length || 1;
              const impact = normImpact(f);
              const isLawsuitTrigger = LAWSUIT_TRIGGER_RULES.has(f.ruleId);
              const citations = CASE_CITATIONS[f.ruleId];

              return (
                <div
                  key={f.ruleId}
                  className="flex flex-col gap-1.5 rounded-xl bg-slate-900 border border-slate-700 p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Rule badge */}
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-900 text-red-100 border border-red-700">
                      {f.ruleId}
                    </span>
                    {/* Node count */}
                    <span className="text-xs text-slate-300 font-medium">
                      {nodeCount} element{nodeCount !== 1 ? 's' : ''}
                    </span>
                    {/* Impact */}
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full border font-semibold ${
                        impact === 'critical'
                          ? 'bg-red-950 text-red-100 border-red-700'
                          : impact === 'serious'
                          ? 'bg-orange-900 text-orange-100 border-orange-700'
                          : impact === 'moderate'
                          ? 'bg-amber-900 text-amber-100 border-amber-700'
                          : 'bg-slate-700 text-slate-200 border-slate-600'
                      }`}
                    >
                      {impact}
                    </span>
                    {/* Lawsuit trigger badge */}
                    {isLawsuitTrigger && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-950 text-rose-300 border border-rose-700">
                        Lawsuit Trigger
                      </span>
                    )}
                  </div>

                  {/* Description */}
                  {f.description && (
                    <p className="text-slate-300 text-xs leading-relaxed">{f.description}</p>
                  )}

                  {/* Case citations */}
                  {citations && (
                    <p className="text-xs text-slate-300">
                      <span className="text-slate-200 font-semibold">Precedent: </span>{citations}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Priority Checklist */}
      <div className="rounded-2xl bg-slate-800 border border-slate-700 p-6 shadow-md">
        <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-4">
          Priority Actions
        </h3>
        <ul className="space-y-3">
          {[
            {
              num: '01',
              text: 'Fix critical/serious violations first',
              sub: 'Reduces ~80% of legal exposure',
            },
            {
              num: '02',
              text: 'Re-scan after each sprint & retain history',
              sub: 'Builds an audit trail for legal defence',
            },
            {
              num: '03',
              text: 'Publish an Accessibility Statement',
              sub: 'Include a contact channel for user reports',
            },
          ].map(({ num, text, sub }) => (
            <li
              key={text}
              className="flex items-start gap-3 rounded-xl bg-slate-900 border border-slate-700 px-4 py-3"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-indigo-900/60 font-mono text-xs font-bold text-indigo-300 border border-indigo-700/50">
                {num}
              </span>
              <div>
                <p className="text-sm font-semibold text-white">{text}</p>
                <p className="text-xs text-slate-400 mt-0.5">{sub}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
