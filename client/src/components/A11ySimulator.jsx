import { useState } from 'react';

export const VISION_FILTERS = [
  { id: 'normal', label: 'Normal Vision', desc: 'Default visual perception' },
  { id: 'protanopia', label: 'Protanopia', desc: 'Red-blind (1% of males)' },
  { id: 'deuteranopia', label: 'Deuteranopia', desc: 'Green-blind (most common, 5% of males)' },
  { id: 'tritanopia', label: 'Tritanopia', desc: 'Blue-yellow blind (rare)' },
  { id: 'achromatopsia', label: 'Achromatopsia', desc: 'Complete color blindness (grayscale)' },
  { id: 'blur', label: 'Low Vision / Cataracts', desc: 'Reduced visual acuity and blur' },
];

export default function A11ySimulator({ activeFilter, onFilterChange }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-4 shadow-xs">
      {/* Hidden SVG Filters Definition */}
      <svg className="sr-only" aria-hidden="true">
        <defs>
          <filter id="protanopia-filter">
            <feColorMatrix type="matrix" values="0.567, 0.433, 0, 0, 0  0.558, 0.442, 0, 0, 0  0, 0.242, 0.758, 0, 0  0, 0, 0, 1, 0" />
          </filter>
          <filter id="deuteranopia-filter">
            <feColorMatrix type="matrix" values="0.625, 0.375, 0, 0, 0  0.7, 0.3, 0, 0, 0  0, 0.3, 0.7, 0, 0  0, 0, 0, 1, 0" />
          </filter>
          <filter id="tritanopia-filter">
            <feColorMatrix type="matrix" values="0.95, 0.05, 0, 0, 0  0, 0.433, 0.567, 0, 0  0, 0.475, 0.525, 0, 0  0, 0, 0, 1, 0" />
          </filter>
          <filter id="achromatopsia-filter">
            <feColorMatrix type="matrix" values="0.299, 0.587, 0.114, 0, 0  0.299, 0.587, 0.114, 0, 0  0.299, 0.587, 0.114, 0, 0  0, 0, 0, 1, 0" />
          </filter>
        </defs>
      </svg>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-brand"></span>
          <h4 className="text-xs font-bold uppercase tracking-wider text-muted">
            Vision Deficiency Simulator
          </h4>
        </div>
        {activeFilter !== 'normal' && (
          <button
            type="button"
            onClick={() => onFilterChange('normal')}
            className="text-[11px] font-bold text-brand hover:underline"
          >
            Reset to Normal
          </button>
        )}
      </div>

      <p className="mt-1 text-[11px] text-muted">
        Simulate how users with color vision deficiencies or reduced visual acuity perceive this page.
      </p>

      <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {VISION_FILTERS.map((f) => {
          const isSelected = activeFilter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onFilterChange(f.id)}
              className={`rounded-xl border p-2 text-left transition-all ${
                isSelected
                  ? 'border-brand bg-brand/10 ring-1 ring-brand font-bold text-ink shadow-xs'
                  : 'border-line bg-page text-muted hover:border-slate-300 hover:text-ink'
              }`}
            >
              <p className="text-[11px] font-bold leading-tight">{f.label}</p>
              <p className="mt-0.5 text-[9px] text-muted line-clamp-1">{f.desc}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function getFilterStyle(filterId) {
  switch (filterId) {
    case 'protanopia':
      return { filter: 'url(#protanopia-filter)' };
    case 'deuteranopia':
      return { filter: 'url(#deuteranopia-filter)' };
    case 'tritanopia':
      return { filter: 'url(#tritanopia-filter)' };
    case 'achromatopsia':
      return { filter: 'url(#achromatopsia-filter)' };
    case 'blur':
      return { filter: 'blur(2.5px) contrast(0.85)' };
    default:
      return {};
  }
}
