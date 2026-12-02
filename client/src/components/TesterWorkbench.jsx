import React, { useState, useMemo } from 'react';
import { copyText, downloadTextFile } from '../utils/clipboard';

export default function TesterWorkbench({ scan, findings = [] }) {
  const [activeTool, setActiveTool] = useState('bdd');
  const [copiedCode, setCopiedCode] = useState(false);

  const scannedUrl = scan?.scannedUrl || 'https://example.com';

  // Compute digital statistical telemetry
  const telemetry = useMemo(() => {
    const totalFindings = findings.length;
    const totalElements = findings.reduce(
      (sum, f) => sum + (f.nodeCount || f.nodes?.length || 1),
      0
    );

    const categories = {
      perceivable: findings.filter((f) => ['color-contrast', 'image-alt', 'input-image-alt', 'link-in-text-block'].includes(f.ruleId)).length,
      operable: findings.filter((f) => ['keyboard-nav', 'bypass', 'focus-order-semantics', 'target-size', 'link-name', 'tabindex', 'nested-interactive', 'landmark-one-main', 'region', 'scrollable-region-focusable'].includes(f.ruleId)).length,
      understandable: findings.filter((f) => ['html-has-lang', 'html-lang-valid', 'label', 'form-label', 'select-name', 'heading-order', 'document-title'].includes(f.ruleId)).length,
      robust: findings.filter((f) => ['aria-required-attr', 'aria-valid-attr', 'aria-allowed-role', 'duplicate-id', 'duplicate-id-active', 'duplicate-id-aria', 'button-name', 'list', 'listitem'].includes(f.ruleId)).length,
    };

    const criticalCount = findings.filter((f) => String(f.axeImpact || f.impact || '').toUpperCase() === 'CRITICAL').length;
    const seriousCount = findings.filter((f) => String(f.axeImpact || f.impact || '').toUpperCase() === 'SERIOUS').length;
    const cleanRate = totalElements > 0 ? Math.max(0, 100 - Math.min(100, Math.round(totalElements * 2.5))) : 100;

    return {
      totalFindings,
      totalElements,
      categories,
      criticalCount,
      seriousCount,
      cleanRate,
    };
  }, [findings]);

  // Generate BDD Gherkin Scenarios for QA Engineers
  const bddScenarios = useMemo(() => {
    if (findings.length === 0) {
      return `@accessibility @wcag21
Feature: Accessibility Conformance Verification
  Site: ${scannedUrl}

  Scenario: Full Baseline Conformance
    Given user visits "${scannedUrl}"
    Then page has zero automated WCAG 2.1 AA accessibility violations
    And all interactive elements maintain keyboard accessibility`;
    }

    const scenarios = findings.slice(0, 5).map((f, i) => {
      const rule = f.ruleId;
      const selector = f.nodes?.[0]?.selector || 'target-element';
      return `  @a11y-defect-${i + 1} @severity-${(f.axeImpact || 'moderate').toLowerCase()}
  Scenario: Verification of ${rule}
    Given the tester navigates to "${scannedUrl}"
    When inspecting the element "${selector.replace(/"/g, '\\"')}"
    Then the element must conform to WCAG rule "${rule}"
    And assistive technology should announce valid name, role, and state`;
    });

    return `@accessibility @wcag21 @regression
Feature: Automated Accessibility Regression Suite
  Target URL: ${scannedUrl}
  Total Detected Barriers: ${findings.length}

${scenarios.join('\n\n')}
`;
  }, [findings, scannedUrl]);

  // 1-Click Browser Audit Bookmarklet
  const bookmarkletCode = useMemo(() => {
    return `javascript:(function(){
  var c = 0;
  document.querySelectorAll('img:not([alt]), button:empty:not([aria-label]), input:not([aria-label]):not([id])').forEach(function(el){
    el.style.outline = '3px dashed #ef4444';
    el.title = 'A11y Warning: Missing label or alt attribute';
    c++;
  });
  alert('AccessFlow Quick DOM Audit: Found ' + c + ' elements requiring immediate inspection.');
})();`.replace(/\n\s*/g, '');
  }, []);

  const handleCopy = async (text) => {
    const ok = await copyText(text);
    if (ok) {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Digital Telemetry Header */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6 text-white shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-slate-800/80 px-3 py-1 font-mono text-xs font-semibold text-slate-300 border border-slate-700">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
              <span>QA Telemetry &amp; Automation Suite</span>
            </div>
            <h2 className="mt-2 text-xl font-bold tracking-tight">QA Engineering Workbench</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Diagnostic telemetry, BDD regression generators, and rapid DOM audit scripts for SQA engineers.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 px-4 py-2.5 text-right font-mono">
              <span className="text-[10px] uppercase text-slate-300">Compliance Index</span>
              <p className="text-xl font-bold text-white">{telemetry.cleanRate}%</p>
            </div>
          </div>
        </div>

        {/* Digital Telemetry Gauges */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 font-mono text-xs">
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
            <span className="text-slate-400 block text-[10px] uppercase">Perceivable</span>
            <p className="mt-1 text-lg font-bold text-slate-100">{telemetry.categories.perceivable} barriers</p>
            <div className="mt-2 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-500 rounded-full"
                style={{ width: `${Math.min(100, telemetry.categories.perceivable * 20)}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
            <span className="text-slate-400 block text-[10px] uppercase">Operable</span>
            <p className="mt-1 text-lg font-bold text-slate-100">{telemetry.categories.operable} barriers</p>
            <div className="mt-2 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-cyan-500 rounded-full"
                style={{ width: `${Math.min(100, telemetry.categories.operable * 20)}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
            <span className="text-slate-400 block text-[10px] uppercase">Understandable</span>
            <p className="mt-1 text-lg font-bold text-slate-100">{telemetry.categories.understandable} barriers</p>
            <div className="mt-2 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full"
                style={{ width: `${Math.min(100, telemetry.categories.understandable * 20)}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
            <span className="text-slate-400 block text-[10px] uppercase">Robust</span>
            <p className="mt-1 text-lg font-bold text-slate-100">{telemetry.categories.robust} barriers</p>
            <div className="mt-2 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full"
                style={{ width: `${Math.min(100, telemetry.categories.robust * 20)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Tool Tabs */}
      <div className="flex border-b border-line gap-2" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTool === 'bdd'}
          onClick={() => setActiveTool('bdd')}
          className={`px-4 py-2 text-xs font-bold transition-all border-b-2 -mb-px ${
            activeTool === 'bdd'
              ? 'border-brand text-brand'
              : 'border-transparent text-muted hover:text-ink'
          }`}
        >
          BDD Gherkin Test Suite
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTool === 'bookmarklet'}
          onClick={() => setActiveTool('bookmarklet')}
          className={`px-4 py-2 text-xs font-bold transition-all border-b-2 -mb-px ${
            activeTool === 'bookmarklet'
              ? 'border-brand text-brand'
              : 'border-transparent text-muted hover:text-ink'
          }`}
        >
          Live DOM Audit Bookmarklet
        </button>
      </div>

      {/* Tab 1: BDD Gherkin Test Suite */}
      {activeTool === 'bdd' && (
        <div className="rounded-2xl border border-line bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-ink">Cucumber / SpecFlow Feature Scenarios</h3>
              <p className="text-xs text-muted mt-0.5">Automated BDD test cases generated directly from scan findings.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(bddScenarios)}
                className="rounded-xl border border-line bg-page px-3 py-1.5 text-xs font-semibold text-ink hover:bg-slate-200 transition-colors"
              >
                {copiedCode ? 'Copied' : 'Copy Scenarios'}
              </button>
              <button
                type="button"
                onClick={() => downloadTextFile(`accessibility-scan-${scan?.id || 'suite'}.feature`, bddScenarios)}
                className="rounded-xl bg-forest px-3 py-1.5 text-xs font-semibold text-[var(--color-btn-fg)] hover:bg-forest-mid transition-colors"
              >
                Download .feature
              </button>
            </div>
          </div>

          <div tabIndex={0} aria-label="BDD Gherkin test suite" className="mt-4 rounded-xl bg-slate-950 p-4 font-mono text-xs text-slate-200 overflow-x-auto border border-slate-800">
            <pre>
              <code>{bddScenarios}</code>
            </pre>
          </div>
        </div>
      )}

      {/* Tab 2: Bookmarklet */}
      {activeTool === 'bookmarklet' && (
        <div className="rounded-2xl border border-line bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-ink">Zero-Install DOM Auditor Bookmarklet</h3>
              <p className="text-xs text-muted mt-0.5">Drag to your browser bookmarks bar or copy script to inspect live pages.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(bookmarkletCode)}
                className="rounded-xl border border-line bg-page px-3 py-1.5 text-xs font-semibold text-ink hover:bg-slate-200 transition-colors"
              >
                {copiedCode ? 'Copied' : 'Copy Script'}
              </button>
              <button
                type="button"
                onClick={() => downloadTextFile('accessflow-audit-bookmarklet.js.txt', bookmarkletCode)}
                className="rounded-xl bg-forest px-3 py-1.5 text-xs font-semibold text-[var(--color-btn-fg)] hover:bg-forest-mid transition-colors"
              >
                Download
              </button>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-line bg-page p-4 text-xs">
            <span className="font-semibold text-ink">Installation Guide:</span>
            <ol className="mt-2 list-decimal pl-5 space-y-1 text-slate-700">
              <li>Create a new bookmark in your browser (Ctrl+D / Cmd+D).</li>
              <li>Set the bookmark name to <code className="font-bold text-brand">AccessFlow Audit</code>.</li>
              <li>Paste the JavaScript snippet below into the URL field.</li>
              <li>Click the bookmark on any live site to outline accessibility barriers with red dashed lines.</li>
            </ol>
          </div>

          <div tabIndex={0} aria-label="Browser bookmarklet JavaScript code" className="mt-4 rounded-xl bg-slate-950 p-4 font-mono text-xs text-indigo-200 overflow-x-auto border border-slate-800">
            <pre>
              <code>{bookmarkletCode}</code>
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
