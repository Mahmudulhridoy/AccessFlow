import React, { useState } from 'react';

// Impact levels: 'BLOCKS' | 'DEGRADES' | 'MINOR' | 'OK'
const AT_IMPACT = {
  'color-contrast': { nvda: 'OK', jaws: 'OK', vo_mac: 'OK', vo_ios: 'OK', talkback: 'OK', narrator: 'OK', note: 'Visual-only contrast issue; screen reader users unaffected visually' },
  'image-alt': { nvda: 'BLOCKS', jaws: 'BLOCKS', vo_mac: 'BLOCKS', vo_ios: 'BLOCKS', talkback: 'BLOCKS', narrator: 'BLOCKS', note: 'Image announced as filename or skipped entirely' },
  'input-image-alt': { nvda: 'BLOCKS', jaws: 'BLOCKS', vo_mac: 'BLOCKS', vo_ios: 'BLOCKS', talkback: 'BLOCKS', narrator: 'BLOCKS', note: 'Image button has no spoken accessible label' },
  'form-label': { nvda: 'BLOCKS', jaws: 'BLOCKS', vo_mac: 'DEGRADES', vo_ios: 'DEGRADES', talkback: 'BLOCKS', narrator: 'DEGRADES', note: 'Field announced as "Edit blank" with no label context' },
  label: { nvda: 'BLOCKS', jaws: 'BLOCKS', vo_mac: 'DEGRADES', vo_ios: 'DEGRADES', talkback: 'BLOCKS', narrator: 'DEGRADES', note: 'Input announced without its form field label' },
  'select-name': { nvda: 'BLOCKS', jaws: 'BLOCKS', vo_mac: 'DEGRADES', vo_ios: 'DEGRADES', talkback: 'BLOCKS', narrator: 'DEGRADES', note: 'Dropdown menu lacks an accessible label' },
  'button-name': { nvda: 'BLOCKS', jaws: 'BLOCKS', vo_mac: 'BLOCKS', vo_ios: 'BLOCKS', talkback: 'BLOCKS', narrator: 'BLOCKS', note: 'Button read as generic "button" with no action description' },
  'link-name': { nvda: 'DEGRADES', jaws: 'DEGRADES', vo_mac: 'DEGRADES', vo_ios: 'DEGRADES', talkback: 'DEGRADES', narrator: 'DEGRADES', note: 'Link text missing or ambiguous in screen reader link list' },
  'link-in-text-block': { nvda: 'OK', jaws: 'OK', vo_mac: 'OK', vo_ios: 'OK', talkback: 'OK', narrator: 'OK', note: 'Visual link distinction issue; screen readers announce link role' },
  'keyboard-nav': { nvda: 'BLOCKS', jaws: 'BLOCKS', vo_mac: 'BLOCKS', vo_ios: 'MINOR', talkback: 'MINOR', narrator: 'BLOCKS', note: 'Keyboard users cannot reach or activate control' },
  'nested-interactive': { nvda: 'BLOCKS', jaws: 'BLOCKS', vo_mac: 'DEGRADES', vo_ios: 'DEGRADES', talkback: 'BLOCKS', narrator: 'DEGRADES', note: 'Nested clickable controls swallow focus and confuse actions' },
  tabindex: { nvda: 'DEGRADES', jaws: 'DEGRADES', vo_mac: 'DEGRADES', vo_ios: 'MINOR', talkback: 'MINOR', narrator: 'DEGRADES', note: 'Positive tabindex scrambles sequential reading navigation order' },
  'html-has-lang': { nvda: 'MINOR', jaws: 'MINOR', vo_mac: 'DEGRADES', vo_ios: 'DEGRADES', talkback: 'MINOR', narrator: 'MINOR', note: 'Wrong pronunciation profile selected by speech synthesizer' },
  'html-lang-valid': { nvda: 'MINOR', jaws: 'MINOR', vo_mac: 'DEGRADES', vo_ios: 'DEGRADES', talkback: 'MINOR', narrator: 'MINOR', note: 'Invalid language subtag prevents automatic voice switching' },
  'document-title': { nvda: 'DEGRADES', jaws: 'DEGRADES', vo_mac: 'DEGRADES', vo_ios: 'MINOR', talkback: 'MINOR', narrator: 'DEGRADES', note: 'Window/tab switch announces raw URL instead of page title' },
  'aria-required-attr': { nvda: 'DEGRADES', jaws: 'DEGRADES', vo_mac: 'DEGRADES', vo_ios: 'DEGRADES', talkback: 'DEGRADES', narrator: 'DEGRADES', note: 'Required ARIA state/property omitted from accessibility tree' },
  'aria-valid-attr': { nvda: 'DEGRADES', jaws: 'DEGRADES', vo_mac: 'DEGRADES', vo_ios: 'DEGRADES', talkback: 'DEGRADES', narrator: 'DEGRADES', note: 'Misspelled or invalid aria-* attribute ignored by AT' },
  'aria-allowed-role': { nvda: 'DEGRADES', jaws: 'DEGRADES', vo_mac: 'MINOR', vo_ios: 'MINOR', talkback: 'DEGRADES', narrator: 'DEGRADES', note: 'Conflicting ARIA role overrides native control semantics' },
  'heading-order': { nvda: 'DEGRADES', jaws: 'DEGRADES', vo_mac: 'DEGRADES', vo_ios: 'MINOR', talkback: 'MINOR', narrator: 'DEGRADES', note: 'Skipped heading levels disrupt H-key rapid document navigation' },
  'landmark-one-main': { nvda: 'DEGRADES', jaws: 'DEGRADES', vo_mac: 'DEGRADES', vo_ios: 'MINOR', talkback: 'MINOR', narrator: 'DEGRADES', note: 'Missing <main> region breaks quick landmark jump navigation' },
  region: { nvda: 'MINOR', jaws: 'MINOR', vo_mac: 'DEGRADES', vo_ios: 'MINOR', talkback: 'MINOR', narrator: 'MINOR', note: 'Orphan content outside semantic landmarks requires linear reading' },
  bypass: { nvda: 'DEGRADES', jaws: 'DEGRADES', vo_mac: 'MINOR', vo_ios: 'MINOR', talkback: 'MINOR', narrator: 'DEGRADES', note: 'User must tab through entire header/nav on every page load' },
  'duplicate-id': { nvda: 'MINOR', jaws: 'MINOR', vo_mac: 'MINOR', vo_ios: 'MINOR', talkback: 'MINOR', narrator: 'MINOR', note: 'Duplicate id may bind wrong aria-labelledby text' },
  'duplicate-id-active': { nvda: 'DEGRADES', jaws: 'DEGRADES', vo_mac: 'DEGRADES', vo_ios: 'MINOR', talkback: 'MINOR', narrator: 'DEGRADES', note: 'Duplicate interactive id breaks focus restoration & label lookup' },
  'duplicate-id-aria': { nvda: 'DEGRADES', jaws: 'DEGRADES', vo_mac: 'DEGRADES', vo_ios: 'DEGRADES', talkback: 'DEGRADES', narrator: 'DEGRADES', note: 'ARIA reference resolves unpredictably when IDs collide' },
  'target-size': { nvda: 'OK', jaws: 'OK', vo_mac: 'OK', vo_ios: 'DEGRADES', talkback: 'DEGRADES', narrator: 'OK', note: 'Small touch hitboxes hinder TalkBack/VoiceOver explore-by-touch' },
  'focus-order-semantics': { nvda: 'DEGRADES', jaws: 'DEGRADES', vo_mac: 'DEGRADES', vo_ios: 'DEGRADES', talkback: 'MINOR', narrator: 'DEGRADES', note: 'Reading sequence diverges from logical/visual flow' },
  'scrollable-region-focusable': { nvda: 'BLOCKS', jaws: 'BLOCKS', vo_mac: 'MINOR', vo_ios: 'MINOR', talkback: 'MINOR', narrator: 'BLOCKS', note: 'Keyboard-only user cannot scroll overflowed region' },
};

const DEFAULT_AT = {
  nvda: 'MINOR',
  jaws: 'MINOR',
  vo_mac: 'MINOR',
  vo_ios: 'MINOR',
  talkback: 'MINOR',
  narrator: 'MINOR',
  note: 'Manual verification recommended',
};

const AT_COLUMNS = [
  { key: 'nvda', label: 'NVDA' },
  { key: 'jaws', label: 'JAWS' },
  { key: 'vo_mac', label: 'VO macOS' },
  { key: 'vo_ios', label: 'VO iOS' },
  { key: 'talkback', label: 'TalkBack' },
  { key: 'narrator', label: 'Narrator' },
];

const AT_MARKET_SHARE = [
  { name: 'JAWS', share: '~53%', desc: 'Desktop enterprise standard', color: 'bg-blue-500', width: 'w-[53%]' },
  { name: 'NVDA', share: '~31%', desc: 'Open-source desktop favorite', color: 'bg-indigo-500', width: 'w-[31%]' },
  { name: 'VoiceOver', share: '~12%', desc: 'macOS & iOS ecosystem', color: 'bg-purple-500', width: 'w-[12%]' },
  { name: 'TalkBack', share: '~6%', desc: 'Android mobile standard', color: 'bg-teal-500', width: 'w-[6%]' },
  { name: 'Narrator', share: 'Growing', desc: 'Windows built-in', color: 'bg-cyan-500', width: 'w-[8%]' },
];

function ImpactPill({ level }) {
  const config = {
    BLOCKS: {
      className: 'bg-red-100 text-red-800 border border-red-300',
      dot: 'bg-red-500',
      label: 'Blocks',
    },
    DEGRADES: {
      className: 'bg-orange-100 text-orange-800 border border-orange-200',
      dot: 'bg-orange-500',
      label: 'Degrades',
    },
    MINOR: {
      className: 'bg-yellow-50 text-yellow-800 border border-yellow-200',
      dot: 'bg-yellow-500',
      label: 'Minor',
    },
    OK: {
      className: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
      dot: 'bg-emerald-500',
      label: 'OK',
    },
  };

  const { className, dot, label } = config[level] || config.MINOR;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}

export default function ATCompatibilityMatrix({ findings = [] }) {
  const [impactFilter, setImpactFilter] = useState('ALL');
  const uniqueFindings = Array.from(
    new Map(findings.map((f) => [f.ruleId, f])).values()
  );

  const getImpact = (ruleId) => AT_IMPACT[ruleId] || DEFAULT_AT;

  const filteredFindings = uniqueFindings.filter((f) => {
    if (impactFilter === 'ALL') return true;
    const impact = getImpact(f.ruleId);
    return AT_COLUMNS.some((col) => impact[col.key] === impactFilter);
  });

  const jawsNvdaBlocks = uniqueFindings.filter((f) => {
    const impact = getImpact(f.ruleId);
    return impact.jaws === 'BLOCKS' || impact.nvda === 'BLOCKS';
  }).length;

  const voIosAffected = uniqueFindings.filter((f) => {
    const impact = getImpact(f.ruleId);
    return impact.vo_ios === 'BLOCKS' || impact.vo_ios === 'DEGRADES';
  }).length;

  return (
    <div className="space-y-5 font-sans">
      {/* Header Card */}
      <div className="rounded-2xl bg-gradient-to-br from-teal-900 to-cyan-950 p-6 shadow-xl text-white">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-cyan-200">
              <span>Assistive Technology Matrix</span>
              <span className="text-white/40">•</span>
              <span>Screen Reader Verification</span>
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight">
              Screen Reader Compatibility Engine
            </h2>
            <p className="mt-1 text-cyan-300 text-xs">
              Simulated functional impact across 6 primary assistive screen readers.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-white/10 rounded-xl px-4 py-2 border border-white/10">
            <span className="text-cyan-200 text-xs font-medium">
              {uniqueFindings.length} rule{uniqueFindings.length !== 1 ? 's' : ''} evaluated
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-5 flex flex-wrap gap-2.5 items-center">
          <span className="text-xs font-semibold text-cyan-400 uppercase tracking-wider mr-1">
            Status:
          </span>
          {[
            { label: 'Blocks', desc: 'critical barrier', dot: 'bg-red-400', className: 'bg-red-900/60 text-red-200 border border-red-700' },
            { label: 'Degrades', desc: 'suboptimal UX', dot: 'bg-orange-400', className: 'bg-orange-900/60 text-orange-200 border border-orange-700' },
            { label: 'Minor', desc: 'subtle', dot: 'bg-yellow-400', className: 'bg-yellow-900/40 text-yellow-200 border border-yellow-700' },
            { label: 'OK', desc: 'unaffected', dot: 'bg-emerald-400', className: 'bg-emerald-900/40 text-emerald-200 border border-emerald-700' },
          ].map(({ label, desc, dot, className }) => (
            <span
              key={label}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${className}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
              {label}
              <span className="opacity-70 font-normal text-[11px]">({desc})</span>
            </span>
          ))}
        </div>
      </div>

      {/* Main Content: Table + Sidebar */}
      <div className="flex flex-col xl:flex-row gap-5">
        {/* Matrix Table */}
        <div className="flex-1 min-w-0 bg-white rounded-2xl shadow border border-line">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-line">
            <div>
              <h3 className="font-semibold text-ink text-sm">Assistive Tech Verification Grid</h3>
              <p className="text-xs text-muted mt-0.5">
                Impact by specific assistive engine on standard user journeys
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by assistive impact">
              {[
                ['ALL', 'All'],
                ['BLOCKS', 'Blocks'],
                ['DEGRADES', 'Degrades'],
                ['MINOR', 'Minor'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setImpactFilter(key)}
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    impactFilter === key
                      ? 'bg-forest text-[var(--color-btn-fg)] shadow-xs'
                      : 'border border-line bg-page text-ink hover:bg-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filteredFindings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted">
              <p className="font-medium">No matching rules for this filter</p>
              <p className="text-xs mt-1">Select All or run a scan to inspect assistive technology behavior</p>
            </div>
          ) : (
            <div tabIndex={0} aria-label="Assistive technology compatibility table" className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-page border-b border-line text-muted">
                    <th className="sticky left-0 z-10 bg-page px-4 py-3 text-left font-semibold whitespace-nowrap border-r border-line min-w-[160px]">
                      Violation
                    </th>
                    {AT_COLUMNS.map((col) => (
                      <th
                        key={col.key}
                        className="px-3 py-3 text-center font-semibold whitespace-nowrap min-w-[90px]"
                      >
                        {col.label}
                      </th>
                    ))}
                    <th className="px-4 py-3 text-left font-semibold min-w-[220px]">
                      Behavior Note
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredFindings.map((finding, idx) => {
                    const impact = getImpact(finding.ruleId);
                    const isEven = idx % 2 === 0;
                    return (
                      <tr
                        key={finding.ruleId}
                        className={`transition-colors hover:bg-page/70 ${
                          isEven ? 'bg-white' : 'bg-page/40'
                        }`}
                      >
                        <td
                          className={`sticky left-0 z-10 px-4 py-3 border-r border-line font-mono text-xs font-semibold whitespace-nowrap ${
                            isEven ? 'bg-white' : 'bg-page/90'
                          }`}
                        >
                          <span className="font-bold text-brand">
                            {finding.ruleId}
                          </span>
                          {finding.nodeCount != null && (
                            <span className="ml-1.5 text-muted font-normal font-sans text-[11px]">
                              ({finding.nodeCount})
                            </span>
                          )}
                        </td>

                        {AT_COLUMNS.map((col) => (
                          <td key={col.key} className="px-3 py-3 text-center">
                            <ImpactPill level={impact[col.key]} />
                          </td>
                        ))}

                        <td className="px-4 py-3 text-xs text-slate-700 leading-relaxed">
                          {impact.note}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* AT Usage Stats Sidebar */}
        <div className="xl:w-64 shrink-0 space-y-4">
          <div className="bg-white rounded-2xl shadow border border-line p-5">
            <h3 className="font-semibold text-ink text-xs uppercase tracking-wider mb-1">
              AT Market Share
            </h3>
            <p className="text-[11px] text-muted mb-4">
              Real-world screen reader usage (WebAIM Survey)
            </p>
            <div className="space-y-3">
              {AT_MARKET_SHARE.map((at) => (
                <div key={at.name}>
                  <div className="flex justify-between items-baseline mb-1">
                    <span className="text-xs font-semibold text-slate-700">
                      {at.name}
                    </span>
                    <span className="text-xs font-bold text-ink">
                      {at.share}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${at.color} ${at.width}`}
                    />
                  </div>
                  <p className="text-[10px] text-muted mt-0.5">{at.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Summary Insight Card */}
      {uniqueFindings.length > 0 && (
        <div className="rounded-2xl bg-gradient-to-r from-slate-900 to-indigo-950 p-5 shadow-lg text-white">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="bg-red-950/40 border border-red-800/40 rounded-xl px-4 py-3">
              <span className="text-2xl font-bold text-red-400 block">
                {jawsNvdaBlocks}
              </span>
              <p className="text-red-200 text-xs mt-1">
                Violations blocking <span className="font-semibold text-white">JAWS &amp; NVDA</span> desktop users (~84% market share).
              </p>
            </div>
            <div className="bg-amber-950/40 border border-amber-800/40 rounded-xl px-4 py-3">
              <span className="text-2xl font-bold text-amber-400 block">
                {voIosAffected}
              </span>
              <p className="text-amber-200 text-xs mt-1">
                Violations degrading <span className="font-semibold text-white">VoiceOver on iOS</span> mobile users.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
