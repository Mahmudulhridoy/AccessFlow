import { useId, useState } from 'react';

const CONTRAST_PAIRS = [
  {
    id: 'cream-forest',
    name: 'Butter Cream + Forest Green',
    bg: '#FAF6EC',
    fg: '#143528',
    ratio: '12.9 : 1',
    grade: 'AAA Pass',
    passing: true,
    note: 'Primary editorial typography & serene long-form readability',
  },
  {
    id: 'forest-pink',
    name: 'Forest Green + Rose Pink',
    bg: '#143528',
    fg: '#FF94C2',
    ratio: '6.3 : 1',
    grade: 'AA Pass',
    passing: true,
    note: 'Calm highlight tags & status badges on deep forest surfaces',
  },
  {
    id: 'pink-white-caution',
    name: 'Hot Pink + White (Small Text Caution)',
    bg: '#E42374',
    fg: '#FFFFFF',
    ratio: '3.9 : 1',
    grade: 'Large Text Only',
    passing: false,
    note: 'AccessFlow flags 14px body text here and suggests #B81157 (5.8:1 AA)',
  },
];

const FOCUS_NODES = [
  { step: 1, label: 'Skip Link', tag: '<a href="#main">', note: 'Reveals cleanly on first Tab press' },
  { step: 2, label: 'Primary Action', tag: '<button type="button">', note: '3px Hot Pink outer focus ring' },
  { step: 3, label: 'URL Input', tag: '<label for="url">', note: 'Programmatically linked via for/id' },
  { step: 4, label: 'Run Audit', tag: '<button type="submit">', note: '48px touch target for mobile & desktop' },
];

export function InteractivePlayground() {
  const baseId = useId();
  const [activeTab, setActiveTab] = useState(0);
  const [pairIdx, setPairIdx] = useState(0);
  const [focusStep, setFocusStep] = useState(0);
  const [fixApplied, setFixApplied] = useState(false);

  const tabs = [
    { id: 'focus', label: 'Focus Order Map' },
    { id: 'contrast', label: 'Contrast & Palette Check' },
    { id: 'remediation', label: 'Verified Code Fix' },
  ];

  const handleTabKeyDown = (e, idx) => {
    let nextIdx = idx;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = tabs.length - 1;
    else return;

    e.preventDefault();
    setActiveTab(nextIdx);
    document.getElementById(`${baseId}-tab-${nextIdx}`)?.focus();
  };

  const pair = CONTRAST_PAIRS[pairIdx];

  return (
    <div className="landing-card-border float-surface-lg overflow-hidden rounded-[28px] border border-sage-line bg-ivory">
      {/* Calm Floating Tab Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-sage-line bg-cream/70 px-6 py-4 md:px-8">
        <div role="tablist" aria-label="Accessibility workspace preview" className="flex flex-wrap gap-2">
          {tabs.map((tab, idx) => {
            const selected = activeTab === idx;
            return (
              <button
                key={tab.id}
                id={`${baseId}-tab-${idx}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${baseId}-panel-${idx}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(idx)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`min-h-[44px] rounded-full px-5 py-2 text-xs font-semibold transition-colors md:text-sm ${
                  selected
                    ? 'bg-forest text-cream shadow-xs'
                    : 'border border-sage-line bg-ivory text-forest hover:bg-cream-deep/60'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <span className="inline-flex items-center gap-2 rounded-full border border-sage-line bg-ivory px-3.5 py-1.5 text-xs font-medium text-forest-soft">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-pink" />
          Interactive Preview
        </span>
      </div>

      {/* Tab Panel 1: Focus Order Map */}
      <div
        id={`${baseId}-panel-0`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-0`}
        hidden={activeTab !== 0}
        className="p-6 md:p-10"
      >
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="inline-block rounded-full bg-pink-soft px-3.5 py-1 text-xs font-bold text-pink-deep">
              WCAG 2.4.3 &amp; 2.4.7
            </span>
            <h3 className="mt-3 font-display text-3xl text-forest md:text-4xl">
              Trace every keyboard Tab stop with clarity.
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-forest-soft">
              Select any step below to inspect how AccessFlow visualizes DOM tab order, focus ring
              visibility, and reachable interactive controls.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {FOCUS_NODES.map((n, i) => (
                <button
                  key={n.step}
                  type="button"
                  onClick={() => setFocusStep(i)}
                  aria-pressed={focusStep === i}
                  className={`min-h-[42px] rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
                    focusStep === i
                      ? 'border-forest bg-forest text-cream'
                      : 'border-sage-line bg-cream text-forest hover:bg-cream-deep'
                  }`}
                >
                  {n.step}. {n.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-sage-line bg-cream/70 p-6">
              <div className="flex items-center justify-between border-b border-sage-line pb-3.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-forest-soft">
                  Keyboard Tab Sequence
                </span>
                <span className="rounded-full bg-forest px-3 py-1 font-mono text-[11px] font-semibold text-cream">
                  Selected: Tab #{FOCUS_NODES[focusStep].step}
                </span>
              </div>

              <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
                {FOCUS_NODES.map((node, i) => {
                  const isFocused = focusStep === i;
                  return (
                    <button
                      key={node.step}
                      type="button"
                      onClick={() => setFocusStep(i)}
                      className={`rounded-2xl border bg-ivory p-4 text-left transition-shadow ${
                        isFocused
                          ? 'border-pink ring-3 ring-pink ring-offset-2 ring-offset-cream shadow-md'
                          : 'border-sage-line hover:border-forest/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${
                            isFocused ? 'bg-pink-deep text-white' : 'bg-cream-deep text-forest'
                          }`}
                        >
                          {node.step}
                        </span>
                        <code className="rounded-lg bg-cream px-2 py-0.5 text-[11px] text-forest">
                          {node.tag}
                        </code>
                      </div>
                      <p className="mt-3 text-sm font-bold text-forest">{node.label}</p>
                      <p className="mt-1 text-xs text-forest-soft">{node.note}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Panel 2: Contrast & Palette Audit */}
      <div
        id={`${baseId}-panel-1`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-1`}
        hidden={activeTab !== 1}
        className="p-6 md:p-10"
      >
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="inline-block rounded-full bg-pink-soft px-3.5 py-1 text-xs font-bold text-pink-deep">
              WCAG 1.4.3 &amp; 1.4.11
            </span>
            <h3 className="mt-3 font-display text-3xl text-forest md:text-4xl">
              Test color contrast in real page context.
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-forest-soft">
              Compare surface-and-text pairs to verify normal text (4.5:1) and large headings (3:1)
              before publishing your theme.
            </p>
            <div className="mt-5 space-y-2.5">
              {CONTRAST_PAIRS.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPairIdx(i)}
                  aria-pressed={pairIdx === i}
                  className={`flex min-h-[48px] w-full items-center justify-between rounded-2xl border px-4 py-2.5 text-left text-xs font-semibold transition-colors ${
                    pairIdx === i
                      ? 'border-forest bg-forest text-cream'
                      : 'border-sage-line bg-cream text-forest hover:bg-cream-deep'
                  }`}
                >
                  <span>{item.name}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      item.passing
                        ? 'bg-[#d4f5e2] text-forest'
                        : 'bg-pink-soft text-pink-deep'
                    }`}
                  >
                    {item.ratio}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div
              className="rounded-3xl border border-sage-line p-8 shadow-inner transition-colors"
              style={{ backgroundColor: pair.bg, color: pair.fg }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="rounded-full border border-current/25 px-3 py-1 text-xs font-bold uppercase tracking-wider">
                  Live Contrast Card
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                    pair.passing
                      ? 'bg-[#d4f5e2] text-forest'
                      : 'bg-pink-soft text-pink-deep'
                  }`}
                >
                  {pair.passing ? 'PASS' : 'WARN'} · {pair.grade} ({pair.ratio})
                </span>
              </div>
              <p className="mt-6 font-display text-4xl leading-tight">
                Calm contrast makes every screen effortless to read.
              </p>
              <p className="mt-3 max-w-lg text-sm leading-relaxed">
                {pair.note}. Rendered on {pair.bg} with foreground {pair.fg}.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Panel 3: Verified Code Fix */}
      <div
        id={`${baseId}-panel-2`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-2`}
        hidden={activeTab !== 2}
        className="p-6 md:p-10"
      >
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="inline-block rounded-full bg-pink-soft px-3.5 py-1 text-xs font-bold text-pink-deep">
              Gemini Guidance + Retest
            </span>
            <h3 className="mt-3 font-display text-3xl text-forest md:text-4xl">
              Clear explanations paired with verified markup patches.
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-forest-soft">
              Toggle between the original failing element and AccessFlow’s suggested semantic fix to
              see exactly what changes.
            </p>
            <button
              type="button"
              onClick={() => setFixApplied((v) => !v)}
              className="mt-5 inline-flex min-h-[46px] items-center gap-2 rounded-full bg-pink-deep px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-forest"
            >
              {fixApplied ? 'Show Original Issue' : 'Preview Applied Fix'}
            </button>
          </div>

          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-3xl border border-forest/20 bg-forest text-cream shadow-md">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5 text-xs">
                <span className="font-mono text-cream/85">checkout-button.jsx</span>
                <span
                  className={`rounded-full px-3 py-0.5 font-bold ${
                    fixApplied
                      ? 'bg-[#d4f5e2] text-forest'
                      : 'bg-pink-soft text-pink-deep'
                  }`}
                >
                  {fixApplied ? 'PASS · 0 Violations' : 'FAIL · 2 Violations'}
                </span>
              </div>
              <pre className="overflow-x-auto p-6 font-mono text-xs leading-6">
                {fixApplied ? (
                  <code>{`<button
  type="button"
  aria-label="Complete checkout (3 items)"
  className="bg-[#143528] text-[#FAF6EC] min-h-11 px-5"
>
  <ShoppingBagIcon aria-hidden="true" />
  <span>Checkout</span>
</button>`}</code>
                ) : (
                  <code>{`<div
  onClick={submitCheckout}
  className="bg-[#e8e3d5] text-[#b4ad99] p-1"
>
  <ShoppingBagIcon />
</div>`}</code>
                )}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
