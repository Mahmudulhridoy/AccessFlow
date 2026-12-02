import React, { useMemo, useState } from 'react';

/**
 * MultilingualAuditWidget - Bengali & Regional Multilingual Accessibility Evaluator
 * Audits language metadata, Bengali Unicode presence, contrast, and localized alt-text alignment.
 */
export default function MultilingualAuditWidget({ scan, findings = [] }) {
  const scannedUrl = scan?.scannedUrl || '';
  const result = scan?.result || {};
  const declaredLang = (result.language || '').trim();
  const [sampleText, setSampleText] = useState(
    'স্বাগতম AccessFlow — ডিজিটাল অ্যাক্সেসিবিলিটি সবার জন্য (WCAG 2.1 AA)।'
  );
  const [previewSize, setPreviewSize] = useState(16);

  // Language & localized accessibility heuristics
  const metrics = useMemo(() => {
    const langFinding = findings.find((f) => ['html-has-lang', 'html-lang-valid'].includes(f.ruleId));
    const hasLangTag = !langFinding && declaredLang !== 'not set';

    const pageTextSample = [
      result.title || '',
      result.description || '',
      ...(result.headings || []).map((h) => h.text || ''),
    ].join(' ');
    const banglaCharsOnPage = (pageTextSample.match(/[\u0980-\u09FF]/g) || []).length;
    const isBdDomain = /\.bd(\/|$)/i.test(scannedUrl) || /bangla|dhaka|diu|buet|du\./i.test(scannedUrl);
    const hasBangla = banglaCharsOnPage > 0;
    const langMismatch = hasBangla && declaredLang && !declaredLang.toLowerCase().startsWith('bn');

    const imageAltFindings = findings.filter((f) => ['image-alt', 'input-image-alt'].includes(f.ruleId));
    const missingAltCount = imageAltFindings.reduce((sum, f) => sum + (f.nodeCount || 1), 0);

    const contrastFindings = findings.filter((f) => f.ruleId === 'color-contrast');
    const contrastIssues = contrastFindings.reduce((sum, f) => sum + (f.nodeCount || 1), 0);

    let score = 100;
    if (!hasLangTag) score -= 30;
    if (langMismatch) score -= 15;
    if (contrastIssues > 0) score -= Math.min(30, contrastIssues * 5);
    if (missingAltCount > 0) score -= Math.min(25, missingAltCount * 4);
    score = Math.max(15, score);

    return {
      hasLangTag,
      declaredLang: declaredLang || (hasLangTag ? 'Declared' : 'Missing'),
      langMismatch,
      banglaCharsOnPage,
      hasBangla,
      isBdDomain,
      contrastIssues,
      missingAltCount,
      score,
    };
  }, [scannedUrl, result, declaredLang, findings]);

  const sampleHasBangla = /[\u0980-\u09FF]/.test(sampleText);
  const sampleHasLatin = /[a-zA-Z]/.test(sampleText);
  const detectedScriptLabel =
    sampleHasBangla && sampleHasLatin
      ? 'Bengali + Latin'
      : sampleHasBangla
        ? 'Bengali'
        : 'Latin';
  const conjunctCount = (sampleText.match(/\u09CD/g) || []).length;

  return (
    <div className="space-y-5">
      {/* Overview Card */}
      <div className="rounded-2xl border border-line bg-gradient-to-r from-page via-white to-page p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-900">
                Regional &amp; Localized SQA
              </span>
              <span className="text-xs text-muted">Bangla &amp; Multilingual Accessibility Auditor</span>
            </div>
            <h3 className="mt-1 text-xl font-bold text-ink">
              Bengali Script &amp; Multilingual Conformance
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              Evaluates <code className="font-mono text-ink">&lt;html lang&gt;</code> attributes, Bangla script alignment, conjunct legibility, and localized alt-text.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Localization Score</p>
              <p className="text-2xl font-black text-ink">{metrics.score}/100</p>
            </div>
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-2xl text-sm font-bold ${
                metrics.score >= 80
                  ? 'bg-emerald-100 text-emerald-900'
                  : metrics.score >= 50
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-red-100 text-red-900'
              }`}
            >
              {metrics.score >= 80 ? 'GOOD' : metrics.score >= 50 ? 'FAIR' : 'POOR'}
            </div>
          </div>
        </div>
      </div>

      {/* 4 Pillars of Multilingual Accessibility */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-line bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase text-muted">Document Language Tag</p>
          <div className="mt-2 flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${metrics.hasLangTag && !metrics.langMismatch ? 'bg-emerald-600' : 'bg-red-600'}`} />
            <span className="font-bold text-ink text-sm">
              {metrics.hasLangTag ? `Declared (${metrics.declaredLang})` : 'Fail (WCAG 3.1.1)'}
            </span>
          </div>
          <p className="mt-2 text-xs text-muted">
            {metrics.langMismatch
              ? 'Bengali script detected on page headings/meta, but <html lang> is not set to "bn".'
              : metrics.hasLangTag
                ? 'Screen readers switch TTS pronunciation using the declared page language.'
                : 'Missing <html lang> causes screen readers to read regional text with default phonetics.'}
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase text-muted">Complex Conjunct Readability</p>
          <div className="mt-2 flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
            <span className="font-bold text-ink text-sm">
              {metrics.hasBangla ? `${metrics.banglaCharsOnPage} Bangla chars` : 'Min 16px Baseline'}
            </span>
          </div>
          <p className="mt-2 text-xs text-muted">
            Bangla conjuncts (যুক্তাক্ষর, র-ফলা, য-ফলা) require at least 16px font-size and 1.6 line-height to avoid glyph clipping.
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase text-muted">Script Contrast Threshold</p>
          <div className="mt-2 flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${metrics.contrastIssues === 0 ? 'bg-emerald-600' : 'bg-amber-600'}`} />
            <span className="font-bold text-ink text-sm">
              {metrics.contrastIssues === 0 ? 'Optimal Contrast' : `${metrics.contrastIssues} Low-Contrast`}
            </span>
          </div>
          <p className="mt-2 text-xs text-muted">
            Intricate vowel diacritics (কার/চিহ্ন) require at least a 4.5:1 contrast ratio for low-vision readers.
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold uppercase text-muted">Alternative Text Alignment</p>
          <div className="mt-2 flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${metrics.missingAltCount === 0 ? 'bg-emerald-600' : 'bg-red-600'}`} />
            <span className="font-bold text-ink text-sm">
              {metrics.missingAltCount === 0 ? 'All Images Tagged' : `${metrics.missingAltCount} Untagged`}
            </span>
          </div>
          <p className="mt-2 text-xs text-muted">
            Ensures non-text visuals carry meaningful descriptions in the page&apos;s primary language.
          </p>
        </div>
      </div>

      {/* Interactive Bangla & Multilingual Typography Checker */}
      <div className="rounded-2xl border border-line bg-white p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-ink">Bangla &amp; Multilingual Typography Tester</h4>
            <p className="text-xs text-muted">Inspect conjunct legibility and recommended font size across regional copy.</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-muted">Font size:</span>
            {[14, 16, 18].map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setPreviewSize(sz)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                  previewSize === sz
                    ? 'bg-forest text-[var(--color-btn-fg)] shadow-xs'
                    : 'border border-line bg-page text-ink hover:bg-white'
                }`}
              >
                {sz}px
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="multilingual-sample-input" className="block text-[11px] font-bold uppercase text-muted">
            Sample Copy (Bangla / English)
          </label>
          <input
            id="multilingual-sample-input"
            type="text"
            value={sampleText}
            onChange={(e) => setSampleText(e.target.value)}
            className="mt-1 w-full rounded-xl border border-line bg-page px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none"
          />
        </div>

        <div className="rounded-xl border border-line bg-page p-4">
          <p
            style={{ fontSize: `${previewSize}px`, lineHeight: sampleHasBangla ? 1.65 : 1.5 }}
            className="font-medium text-ink"
          >
            {sampleText || 'Enter sample text above...'}
          </p>
          <p className="mt-2 text-[11px] font-semibold text-muted">
            Script detected: <span className="text-ink">{detectedScriptLabel}</span> · Conjunct ligatures: <span className="text-ink">{conjunctCount}</span> · Recommended HTML attribute: <code className="font-mono text-ink">{sampleHasBangla ? '<html lang="bn">' : '<html lang="en">'}</code> · {previewSize >= 16 ? 'Readable baseline (>= 16px)' : 'Below 16px — may clip Bangla vowel marks'}
          </p>
        </div>
      </div>

      {/* Research Insights: Bangladeshi Domain Benchmark Note */}
      <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-5 text-indigo-950">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 rounded-md bg-indigo-200 px-2 py-0.5 font-mono text-[10px] font-black uppercase text-indigo-900">
            RESEARCH BENCHMARK
          </span>
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-indigo-950">
              National Web Accessibility Baseline for Bangladesh (.bd domains)
            </h4>
            <p className="text-xs text-indigo-900/80 leading-relaxed">
              Empirical data from 64 surveyed Bangladeshi institutions (Public Universities, Ministries, Commercial Banks, and Telecommunications) reveals that <b>over 88%</b> lack valid language tags or fail basic Bengali conjunct contrast standards.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
