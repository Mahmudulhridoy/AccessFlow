import { useState } from 'react';

function getLuminance(hex) {
  let color = hex.replace('#', '');
  if (color.length === 3) {
    color = color.split('').map((c) => c + c).join('');
  }
  const r = parseInt(color.substring(0, 2), 16) / 255;
  const g = parseInt(color.substring(2, 4), 16) / 255;
  const b = parseInt(color.substring(4, 6), 16) / 255;

  const a = [r, g, b].map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}

function getContrastRatio(hex1, hex2) {
  try {
    const l1 = getLuminance(hex1);
    const l2 = getLuminance(hex2);
    const brightest = Math.max(l1, l2);
    const darkest = Math.min(l1, l2);
    return ((brightest + 0.05) / (darkest + 0.05)).toFixed(2);
  } catch {
    return '1.00';
  }
}

export default function ContrastCheckerTool() {
  const [fg, setFg] = useState('#1e293b');
  const [bg, setBg] = useState('#ffffff');

  const ratio = parseFloat(getContrastRatio(fg, bg));
  const passAaNormal = ratio >= 4.5;
  const passAaLarge = ratio >= 3.0;
  const passAaaNormal = ratio >= 7.0;

  return (
    <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-ink flex items-center gap-2">
          <span>Digital Contrast Ratio Tool</span>
        </h3>
        <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-bold text-brand">
          WCAG 1.4.3
        </span>
      </div>
      <p className="mt-1 text-xs text-muted">
        Live color contrast validator for verifying remediations against WCAG AA and AAA standards.
      </p>

      {/* Interactive Color Inputs */}
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="contrast-fg-hex" className="block text-[11px] font-bold uppercase text-muted">Foreground Text</label>
          <div className="mt-1 flex items-center gap-2 rounded-xl border border-line bg-page p-1.5">
            <input
              type="color"
              aria-label="Foreground text color picker"
              value={fg}
              onChange={(e) => setFg(e.target.value)}
              className="h-7 w-7 rounded cursor-pointer border-0 bg-transparent"
            />
            <input
              id="contrast-fg-hex"
              type="text"
              aria-label="Foreground text hex color"
              value={fg}
              onChange={(e) => setFg(e.target.value)}
              className="w-full bg-transparent font-mono text-xs font-bold text-ink focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="contrast-bg-hex" className="block text-[11px] font-bold uppercase text-muted">Background</label>
          <div className="mt-1 flex items-center gap-2 rounded-xl border border-line bg-page p-1.5">
            <input
              type="color"
              aria-label="Background color picker"
              value={bg}
              onChange={(e) => setBg(e.target.value)}
              className="h-7 w-7 rounded cursor-pointer border-0 bg-transparent"
            />
            <input
              id="contrast-bg-hex"
              type="text"
              aria-label="Background hex color"
              value={bg}
              onChange={(e) => setBg(e.target.value)}
              className="w-full bg-transparent font-mono text-xs font-bold text-ink focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Live Sample Card */}
      <div
        className="mt-3 rounded-xl p-3.5 text-center transition-all border border-black/10 shadow-xs"
        style={{ backgroundColor: bg, color: fg }}
      >
        <p className="text-sm font-bold">The quick brown fox jumps over the lazy dog</p>
        <p className="mt-0.5 text-xs">Sample text preview at actual contrast</p>
      </div>

      {/* Result Metrics */}
      <div className="mt-3 flex items-center justify-between rounded-xl bg-page p-3">
        <div>
          <p className="text-[11px] font-bold uppercase text-muted">Contrast Ratio</p>
          <p className="text-2xl font-black text-ink">{ratio} : 1</p>
        </div>
        <div className="flex gap-2">
          <div className="text-center">
            <span className="block text-[10px] font-bold uppercase text-muted">AA Normal</span>
            <span
              className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold ${
                passAaNormal ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}
            >
              {passAaNormal ? 'PASS' : 'FAIL'}
            </span>
          </div>
          <div className="text-center">
            <span className="block text-[10px] font-bold uppercase text-muted">AA Large</span>
            <span
              className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold ${
                passAaLarge ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}
            >
              {passAaLarge ? 'PASS' : 'FAIL'}
            </span>
          </div>
          <div className="text-center">
            <span className="block text-[10px] font-bold uppercase text-muted">AAA</span>
            <span
              className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold ${
                passAaaNormal ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}
            >
              {passAaaNormal ? 'PASS' : 'FAIL'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
