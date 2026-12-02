import { useEffect, useState } from 'react';
import { downloadTextFile } from '../utils/clipboard';

const WCAG_CRITERIA_MAP = [
  { id: '1.1.1', name: 'Non-text Content', level: 'A', rules: ['image-alt', 'input-image-alt'] },
  { id: '1.3.1', name: 'Info and Relationships', level: 'A', rules: ['heading-order', 'label', 'aria-roles'] },
  { id: '1.4.1', name: 'Use of Color', level: 'A', rules: ['link-in-text-block'] },
  { id: '1.4.3', name: 'Contrast (Minimum)', level: 'AA', rules: ['color-contrast'] },
  { id: '2.1.1', name: 'Keyboard', level: 'A', rules: ['tabindex', 'nested-interactive'] },
  { id: '2.4.1', name: 'Bypass Blocks', level: 'A', rules: ['bypass', 'skip-link'] },
  { id: '2.4.2', name: 'Page Titled', level: 'A', rules: ['document-title'] },
  { id: '2.4.4', name: 'Link Purpose (In Context)', level: 'A', rules: ['link-name'] },
  { id: '3.1.1', name: 'Language of Page', level: 'A', rules: ['html-has-lang', 'html-lang-valid'] },
  { id: '4.1.1', name: 'Parsing', level: 'A', rules: ['duplicate-id-active', 'duplicate-id-aria'] },
  { id: '4.1.2', name: 'Name, Role, Value', level: 'A', rules: ['button-name', 'aria-valid-attr', 'aria-allowed-role'] },
];

export default function VpatReportModal({ scan, findings = [], onClose }) {
  const [filter, setFilter] = useState('ALL');

  const evaluatedCriteria = WCAG_CRITERIA_MAP.map((crit) => {
    const matchedFindings = findings.filter((f) => {
      const matchWcag = (f.wcag || []).some((w) => w.criterion === crit.id);
      const matchRule = crit.rules.includes(f.ruleId);
      return matchWcag || matchRule;
    });

    let status = 'Supports';
    let remarks = 'No automated accessibility violations detected for this criterion on tested page.';

    if (matchedFindings.length > 0) {
      status = 'Does Not Support';
      const count = matchedFindings.reduce((sum, f) => sum + (f.nodeCount || 1), 0);
      const ruleNames = matchedFindings.map((f) => f.ruleId).join(', ');
      remarks = `Failed ${matchedFindings.length} rule(s) (${ruleNames}) across ${count} affected elements.`;
    }

    return {
      ...crit,
      status,
      remarks,
      findingsCount: matchedFindings.length,
    };
  });

  const supportedCount = evaluatedCriteria.filter((c) => c.status === 'Supports').length;
  const failedCount = evaluatedCriteria.filter((c) => c.status === 'Does Not Support').length;

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadVpat = () => {
    const lines = [
      `# VPAT® / Accessibility Conformance Report (ACR)`,
      `- **Target URL:** ${scan.scannedUrl}`,
      `- **Scan #:** ${scan.id}`,
      `- **Conformance Rate:** ${Math.round((supportedCount / evaluatedCriteria.length) * 100)}% (${supportedCount}/${evaluatedCriteria.length} criteria supported)`,
      '',
      '| Criterion | Level | Conformance | Remarks |',
      '| --- | --- | --- | --- |',
      ...evaluatedCriteria.map((c) => `| ${c.id} ${c.name} | ${c.level} | ${c.status} | ${c.remarks} |`),
    ].join('\n');
    downloadTextFile(`vpat-scan-${scan.id}.md`, lines, 'text/markdown;charset=utf-8');
  };

  const filtered = evaluatedCriteria.filter((c) => {
    if (filter === 'ALL') return true;
    return c.status === filter;
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="vpat-modal-title"
        className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
          <div>
            <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-bold text-brand">
              Enterprise Compliance
            </span>
            <h2 id="vpat-modal-title" className="mt-2 text-2xl font-black text-ink">
              VPAT® / Accessibility Conformance Report (ACR)
            </h2>
            <p className="mt-1 text-xs text-muted">
              Standard WCAG 2.1 Level AA &amp; Section 508 Conformance Matrix for <b>{scan.scannedUrl}</b>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadVpat}
              className="rounded-xl border border-line bg-page px-3.5 py-2 text-xs font-bold text-ink hover:bg-white"
            >
              Download Markdown
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="rounded-xl border border-line bg-page px-3.5 py-2 text-xs font-bold text-ink hover:bg-white"
            >
              Print VPAT Statement
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close VPAT dialog"
              className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              Close
            </button>
          </div>
        </div>

        {/* Executive Summary Metrics */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl bg-page p-3.5 text-center">
            <p className="text-[11px] font-bold uppercase text-muted">Total Criteria</p>
            <p className="text-2xl font-black text-ink">{evaluatedCriteria.length}</p>
          </div>
          <div className="rounded-2xl bg-emerald-50 p-3.5 text-center border border-emerald-200">
            <p className="text-[11px] font-bold uppercase text-emerald-800">Supports</p>
            <p className="text-2xl font-black text-emerald-900">{supportedCount}</p>
          </div>
          <div className="rounded-2xl bg-red-50 p-3.5 text-center border border-red-200">
            <p className="text-[11px] font-bold uppercase text-red-800">Does Not Support</p>
            <p className="text-2xl font-black text-red-900">{failedCount}</p>
          </div>
          <div className="rounded-2xl bg-blue-50 p-3.5 text-center border border-blue-200">
            <p className="text-[11px] font-bold uppercase text-blue-800">Conformance Rate</p>
            <p className="text-2xl font-black text-blue-900">
              {Math.round((supportedCount / evaluatedCriteria.length) * 100)}%
            </p>
          </div>
        </div>

        {/* Filter Chips */}
        <div className="mt-5 flex gap-2">
          {['ALL', 'Supports', 'Does Not Support'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-all ${
                filter === st
                  ? 'bg-brand text-[var(--color-btn-fg)] shadow-xs'
                  : 'border border-line bg-white text-muted hover:text-ink'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {/* Conformance Matrix Table */}
        <div className="mt-4 overflow-x-auto rounded-2xl border border-line">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase text-muted border-b border-line">
              <tr>
                <th className="p-3">WCAG Criterion</th>
                <th className="p-3">Level</th>
                <th className="p-3">Conformance Level</th>
                <th className="p-3">Remarks and Explanations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-page/50">
                  <td className="p-3 font-bold text-ink">
                    <span>{c.id} {c.name}</span>
                  </td>
                  <td className="p-3 font-semibold text-muted">{c.level}</td>
                  <td className="p-3">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        c.status === 'Supports'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="p-3 text-slate-700 font-medium">{c.remarks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Industry Legal Disclaimer */}
        <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-[11px] text-amber-900 leading-relaxed">
          <p className="font-bold uppercase tracking-wider text-[10px] text-amber-800">
            Mandatory Compliance &amp; Legal Disclaimer
          </p>
          <p className="mt-1">
            This automated Accessibility Conformance Report (ACR / VPAT®) evaluates automated heuristic rulesets against WCAG 2.1 Level AA, European Accessibility Act (EAA 2025 / EN 301 549), and Section 508 standards. Automated scanning identifies approximately 30%–57% of technical accessibility barriers. <b>This report provides engineering insights and does NOT constitute certified legal proof of compliance or legal immunity against ADA/EAA litigation.</b> Complete validation mandates expert manual screen reader (NVDA/VoiceOver) testing and functional task journey audits.
          </p>
        </div>
      </div>
    </div>
  );
}
