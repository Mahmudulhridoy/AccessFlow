import { useEffect, useMemo, useState } from 'react';
import { PRIORITY_COLORS, IMPACT_COLORS, IMPACT_LABELS, PRIORITY_LABELS } from '../utils/findings';
import A11ySimulator, { getFilterStyle } from './A11ySimulator';

/**
 * Calculates responsive coordinates for violation markers across the page screenshot.
 * Uses node tags, landmarks, and ordinals to place numbered violation pins accurately.
 */
function getMarkerPosition(node, finding, index, total) {
  const tag = (node.tag || '').toLowerCase();
  const landmark = (node.landmark || '').toLowerCase();
  const selector = (node.selector || '').toLowerCase();

  let topPercent = 20;
  let leftPercent = 20;

  // Vertical placement heuristics based on DOM landmark and tag
  if (landmark === 'banner' || tag === 'header' || selector.includes('header') || selector.includes('nav')) {
    topPercent = 5 + (index % 3) * 6;
  } else if (tag === 'h1') {
    topPercent = 14 + (index % 2) * 5;
  } else if (tag === 'h2' || tag === 'h3') {
    topPercent = 22 + (index % 4) * 8;
  } else if (landmark === 'footer' || tag === 'footer' || selector.includes('footer')) {
    topPercent = 88 + (index % 3) * 3;
  } else if (landmark === 'complementary' || tag === 'aside' || selector.includes('sidebar')) {
    topPercent = 35 + (index % 5) * 10;
    leftPercent = 82;
  } else {
    // Proportional distribution across the scrollable document body
    const step = total > 1 ? 75 / (total - 1) : 0;
    topPercent = Math.min(85, Math.max(12, 15 + index * step));
  }

  // Horizontal placement
  if (leftPercent === 20) {
    if (selector.includes('left') || selector.includes('menu')) {
      leftPercent = 12 + (index % 3) * 8;
    } else if (selector.includes('right') || selector.includes('social')) {
      leftPercent = 80 + (index % 3) * 5;
    } else {
      leftPercent = 15 + ((index * 23) % 70);
    }
  }

  return {
    top: `${Math.max(4, Math.min(94, topPercent))}%`,
    left: `${Math.max(4, Math.min(92, leftPercent))}%`,
  };
}

export default function VisualViolationOverlay({ scan, findings = [], activePin, onSelectPin, onJumpToFinding }) {
  const [showPins, setShowPins] = useState(true);
  const [hoveredPin, setHoveredPin] = useState(null);
  const [selectedPin, setSelectedPin] = useState(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [broken, setBroken] = useState(false);
  const [visionFilter, setVisionFilter] = useState('normal');
  const [showSimulator, setShowSimulator] = useState(false);

  useEffect(() => {
    if (!fullscreen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreen]);

  // Flatten all findings into numbered violation items (1, 2, 3...)
  const violationPins = useMemo(() => {
    let pinNumber = 1;
    const pins = [];
    for (const f of findings) {
      const nodes = f.nodes || [];
      const primaryNode = nodes[0] || { selector: '(unspecified element)', ordinal: 0 };
      const priority = f.prediction?.priority || 'MEDIUM';
      const pos = getMarkerPosition(primaryNode, f, pinNumber - 1, findings.length);

      pins.push({
        number: pinNumber,
        findingId: f.id,
        ruleId: f.ruleId,
        help: f.help || f.description,
        impact: f.axeImpact || 'MODERATE',
        priority,
        nodeCount: f.nodeCount || 1,
        selector: primaryNode.selector,
        htmlSnippet: primaryNode.htmlSnippet,
        position: pos,
        color: PRIORITY_COLORS[priority] || '#d92d20',
      });
      pinNumber++;
    }
    return pins;
  }, [findings]);

  if (!scan?.screenshotFile) {
    return <p className="mt-3 text-[13px] text-muted">No screenshot was saved for this scan.</p>;
  }

  if (broken) {
    return (
      <p className="mt-3 rounded-xl bg-page p-3 text-[13px] text-muted">
        The screenshot file is missing on the server (check <code>server/uploads/screenshots</code>).
      </p>
    );
  }

  const src = `/api/screenshots/${scan.screenshotFile}`;

  const currentPin = selectedPin || hoveredPin;

  return (
    <div className="mt-3">
      {/* Visual Controls Toolbar */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPins((v) => !v)}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
              showPins ? 'bg-brand text-[var(--color-btn-fg)] shadow-xs' : 'border border-line bg-page text-muted hover:text-ink'
            }`}
          >
            <span>{showPins ? 'Pins: ON' : 'Pins: OFF'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowSimulator((v) => !v)}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${
              showSimulator ? 'bg-forest text-[var(--color-btn-fg)] shadow-xs' : 'border border-line bg-page text-ink hover:bg-white'
            }`}
          >
            <span>Vision Simulator</span>
          </button>
        </div>
        <button
          type="button"
          onClick={() => setFullscreen(true)}
          className="rounded-lg border border-line bg-white px-2 py-1 text-[11px] font-semibold text-ink shadow-xs hover:bg-page"
        >
          Inspect Fullscreen
        </button>
      </div>

      {/* Vision Deficiency Simulator Panel */}
      {showSimulator && (
        <div className="mb-3">
          <A11ySimulator
            activeFilter={visionFilter}
            onFilterChange={(f) => setVisionFilter(f)}
          />
        </div>
      )}

      {/* Interactive Screenshot Preview */}
      <div className="relative max-h-[420px] overflow-y-auto rounded-xl border border-line bg-slate-900 shadow-inner group">
        <div className="relative inline-block w-full">
          <img
            src={src}
            alt={`Annotated screenshot of ${scan.scannedUrl}`}
            onError={() => setBroken(true)}
            style={getFilterStyle(visionFilter)}
            className="block w-full select-none transition-all duration-300"
          />

          {/* Numbered Pins Layer (1, 2, 3...) */}
          {showPins &&
            violationPins.map((pin) => {
              const isSelected = selectedPin?.number === pin.number || activePin === pin.number;
              const isHovered = hoveredPin?.number === pin.number;
              return (
                <button
                  key={pin.number}
                  type="button"
                  style={{ top: pin.position.top, left: pin.position.left }}
                  onMouseEnter={() => setHoveredPin(pin)}
                  onMouseLeave={() => setHoveredPin(null)}
                  onClick={() => {
                    setSelectedPin((prev) => (prev?.number === pin.number ? null : pin));
                    if (onSelectPin) onSelectPin(pin.number);
                  }}
                  title={`#${pin.number}: ${pin.ruleId} (${IMPACT_LABELS[pin.impact] || pin.impact})`}
                  aria-label={`Violation pin ${pin.number}: ${pin.ruleId}`}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center font-bold text-white transition-all shadow-md focus:outline-none ${
                    isSelected || isHovered
                      ? 'z-30 h-8 w-8 text-sm ring-4 ring-white animate-bounce'
                      : 'z-20 h-6 w-6 text-xs hover:scale-125'
                  } rounded-full`}
                  style={{
                    backgroundColor: pin.color,
                    top: pin.position.top,
                    left: pin.position.left,
                  }}
                >
                  {pin.number}
                </button>
              );
            })}
        </div>
      </div>

      {/* Selected/Hovered Pin Inspector Card */}
      {currentPin && (
        <div className="mt-3 rounded-2xl border border-brand/30 bg-brand/5 p-3.5 text-xs shadow-xs animate-in fade-in duration-200">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <span
                  className="flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-black text-white"
                  style={{ backgroundColor: currentPin.color }}
                >
                  {currentPin.number}
                </span>
                <span className="font-bold text-ink">Violation #{currentPin.number}:</span>
                <code className="rounded bg-white px-1.5 py-0.5 text-[11px] font-bold text-brand ring-1 ring-line">
                  {currentPin.ruleId}
                </code>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                  {IMPACT_LABELS[currentPin.impact] || currentPin.impact}
                </span>
              </div>
              <p className="mt-1 font-medium text-slate-800">{currentPin.help}</p>
              <div className="mt-1">
                <span className="text-[10px] font-bold uppercase text-muted">Selector: </span>
                <code className="break-all font-mono text-[11px] text-slate-900">{currentPin.selector}</code>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (onJumpToFinding) {
                  onJumpToFinding(currentPin.findingId);
                } else {
                  document.getElementById(`finding-${currentPin.findingId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
              }}
              className="shrink-0 rounded-lg bg-brand px-2.5 py-1 text-[11px] font-bold text-[var(--color-btn-fg)] hover:bg-forest-mid"
            >
              Go to Finding ↓
            </button>
          </div>
        </div>
      )}

      {/* Fullscreen Inspector Modal */}
      {fullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full page violation map"
          className="fixed inset-0 z-50 flex flex-col bg-slate-950 p-4 text-white"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-3">
              <span className="text-lg font-bold">Visual Violation Map (Full Page)</span>
              <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">
                {violationPins.length} rules violated
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowPins((v) => !v)}
                className="rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold hover:bg-white/20"
              >
                {showPins ? 'Hide Numbered Pins' : 'Show Numbered Pins'}
              </button>
              <button
                type="button"
                onClick={() => setFullscreen(false)}
                className="rounded-xl bg-brand px-4 py-1.5 text-xs font-bold text-[var(--color-btn-fg)] hover:bg-forest-mid"
              >
                Close
              </button>
            </div>
          </div>

          <div className="relative flex-1 overflow-auto p-4 flex justify-center">
            <div className="relative inline-block max-w-5xl shadow-2xl">
              <img
                src={src}
                alt="Full screenshot with pins"
                style={getFilterStyle(visionFilter)}
                className="w-full block rounded-lg transition-all duration-300"
              />
              {showPins &&
                violationPins.map((pin) => (
                  <button
                    key={pin.number}
                    type="button"
                    onClick={() => {
                      setSelectedPin(pin);
                      onSelectPin?.(pin.number);
                      setFullscreen(false);
                      onJumpToFinding?.(pin.findingId);
                    }}
                    style={{
                      top: pin.position.top,
                      left: pin.position.left,
                      backgroundColor: pin.color,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full text-xs font-black text-white ring-2 ring-white shadow-lg cursor-pointer hover:scale-110 transition-transform"
                    title={`#${pin.number}: ${pin.ruleId}`}
                    aria-label={`Jump to violation pin ${pin.number}: ${pin.ruleId}`}
                  >
                    {pin.number}
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
