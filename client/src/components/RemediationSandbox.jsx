import React, { useEffect, useRef, useState } from 'react';
import { verifyFixWithAxe } from '../utils/fixVerifier';
import { copyText } from '../utils/clipboard';

export default function RemediationSandbox({ findings = [] }) {
  const [selectedFindingIndex, setSelectedFindingIndex] = useState(0);
  const previewHostRef = useRef(null);

  const activeFinding = findings[selectedFindingIndex] || findings[0];
  const primaryNode = activeFinding?.nodes?.[0];
  const originalHtml =
    primaryNode?.htmlSnippet ||
    `<${primaryNode?.tag || 'div'} class="element">...</${primaryNode?.tag || 'div'}>`;
  const defaultSuggestedCode =
    activeFinding?.explanation?.exampleCode ||
    activeFinding?.explanation?.suggestedFix ||
    originalHtml;

  const [editableCode, setEditableCode] = useState(defaultSuggestedCode);
  const [copied, setCopied] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [axeResult, setAxeResult] = useState({
    verified: false,
    status: 'PENDING',
    message: 'Testing snippet against axe-core...',
    violations: [],
  });

  useEffect(() => {
    setEditableCode(defaultSuggestedCode);
  }, [activeFinding?.id, defaultSuggestedCode]);

  // Re-verify whenever editableCode or activeFinding changes inside the live ShadowDOM preview host
  useEffect(() => {
    let isCurrent = true;
    setVerifying(true);

    const timer = setTimeout(async () => {
      try {
        const res = await verifyFixWithAxe(editableCode, activeFinding?.ruleId, {
          hostElement: previewHostRef.current,
        });
        if (isCurrent) {
          setAxeResult(res);
          setVerifying(false);
        }
      } catch (err) {
        if (isCurrent) {
          setAxeResult({
            verified: false,
            status: 'ERROR',
            message: err.message,
            violations: [],
          });
          setVerifying(false);
        }
      }
    }, 250);

    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [editableCode, activeFinding?.ruleId]);

  const handleSelectFinding = (idx) => {
    setSelectedFindingIndex(idx);
    const f = findings[idx];
    const nodeHtml =
      f?.nodes?.[0]?.htmlSnippet ||
      `<${f?.nodes?.[0]?.tag || 'div'} class="element">...</${f?.nodes?.[0]?.tag || 'div'}>`;
    const code = f?.explanation?.exampleCode || nodeHtml || '';
    setEditableCode(code);
  };

  const handleCopy = async () => {
    const ok = await copyText(editableCode);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!activeFinding) {
    return <p className="text-muted p-4">No findings available to test in sandbox.</p>;
  }

  const isVerified = axeResult.verified;
  const statusLabel = verifying
    ? 'Verifying with axe-core...'
    : isVerified
      ? 'VERIFIED: Rule Passed'
      : axeResult.status === 'INAPPLICABLE'
        ? 'NO MATCHING ELEMENT'
        : axeResult.status === 'INVALID_HTML'
          ? 'INVALID HTML SNIPPET'
          : 'FAILED / VIOLATION DETECTED';

  return (
    <div className="space-y-5">
      {/* Sandbox Header */}
      <div className="rounded-2xl border border-line bg-gradient-to-r from-page via-white to-page p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
                AI Fix Verification Studio
              </span>
              <span className="text-xs text-muted">Axe-Core Micro-Sandbox Validator</span>
            </div>
            <h3 className="mt-1 text-xl font-bold text-ink">
              Remediation Sandbox &amp; Hallucination Verifier
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              Live Shadow DOM validation checking both <code className="font-mono font-semibold text-ink">{activeFinding.ruleId}</code> and general WCAG regressions.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${
                verifying
                  ? 'bg-slate-100 text-slate-700'
                  : isVerified
                    ? 'border border-emerald-300 bg-emerald-100 text-emerald-900'
                    : 'border border-red-300 bg-red-100 text-red-900'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  verifying ? 'bg-slate-400 animate-pulse' : isVerified ? 'bg-emerald-700' : 'bg-red-700'
                }`}
              />
              {statusLabel}
            </span>

            <button
              type="button"
              onClick={handleCopy}
              className="rounded-xl bg-brand px-3.5 py-2 text-xs font-bold text-[var(--color-btn-fg)] shadow-xs hover:bg-forest-mid transition-colors"
            >
              {copied ? 'Copied Code!' : 'Copy Code'}
            </button>
          </div>
        </div>

        {/* Rule Selector Tabs */}
        <div className="mt-4 flex flex-wrap gap-2">
          {findings.slice(0, 10).map((f, i) => (
            <button
              key={f.id}
              type="button"
              onClick={() => handleSelectFinding(i)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                selectedFindingIndex === i
                  ? 'bg-forest text-[var(--color-btn-fg)] shadow-xs'
                  : 'border border-line bg-white text-ink hover:bg-page'
              }`}
            >
              #{i + 1} {f.ruleId}
            </button>
          ))}
        </div>
      </div>

      {/* Side-by-Side Diff Studio */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Left: Original Broken Element */}
        <div className="rounded-3xl border border-red-200 bg-red-50/40 p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-red-200/60 pb-3">
            <span className="flex items-center gap-2 text-xs font-bold text-red-900">
              <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
              Original Non-Compliant HTML
            </span>
            <span className="rounded-full bg-red-100 px-2 py-0.5 font-mono text-[10px] font-bold text-red-900">
              Violates: {activeFinding.ruleId}
            </span>
          </div>

          <div className="mt-3">
            <p className="text-[11px] font-bold uppercase text-red-900">Target Selector:</p>
            <code className="break-all font-mono text-xs text-red-950 font-bold">
              {primaryNode?.selector || '(selector)'}
            </code>
          </div>

          <pre
            tabIndex={0}
            aria-label="Original non-compliant HTML snippet"
            className="mt-3 max-h-60 overflow-x-auto rounded-2xl bg-white p-4 font-mono text-xs text-red-950 ring-1 ring-red-200 shadow-inner whitespace-pre-wrap"
          >
            <code>{originalHtml}</code>
          </pre>

          <p className="mt-3 text-xs text-red-900 font-medium">
            Root Issue: {activeFinding.help || activeFinding.description}
          </p>
        </div>

        {/* Right: Live Editable Fix Sandbox */}
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50/40 p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-emerald-200/60 pb-3">
            <span className="flex items-center gap-2 text-xs font-bold text-emerald-950">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
              Editable Remediation Playground
            </span>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-950">
              Engine: axe-core {verifying ? 'RUNNING' : axeResult.status}
            </span>
          </div>

          <div className="mt-3">
            <label htmlFor="sandbox-html-editor" className="block text-[11px] font-bold uppercase text-emerald-950">
              Edit / Verify HTML Snippet:
            </label>
            <textarea
              id="sandbox-html-editor"
              value={editableCode}
              onChange={(e) => setEditableCode(e.target.value)}
              rows={6}
              className="mt-1.5 w-full rounded-2xl border border-emerald-300 bg-white p-3 font-mono text-xs text-ink shadow-inner focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
              placeholder="Paste or edit HTML to test in sandbox..."
            />
          </div>

          {/* Isolated Shadow DOM Preview for accurate layout & contrast evaluation */}
          <div className="mt-3">
            <p className="text-[11px] font-bold uppercase text-emerald-950">Live Sandbox Preview:</p>
            <div
              ref={previewHostRef}
              className="mt-1 max-h-36 overflow-auto rounded-xl border border-line bg-white p-2 shadow-inner"
            />
          </div>

          {/* Real-time Axe Validation Result Banner */}
          <div
            role="status"
            className={`mt-3 rounded-xl p-3 text-xs font-bold ${
              verifying
                ? 'border border-line bg-white text-muted'
                : isVerified
                  ? 'border border-emerald-300 bg-emerald-100 text-emerald-950'
                  : 'border border-red-300 bg-red-100 text-red-950'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <span className="leading-relaxed">{axeResult.message}</span>
              <span className="shrink-0 rounded bg-white/70 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider">
                {verifying ? 'CHECKING' : isVerified ? 'PASSED 0 VIOLATIONS' : axeResult.status}
              </span>
            </div>
            {axeResult.violations?.length > 1 && (
              <ul className="mt-2 list-disc space-y-0.5 pl-4 text-[11px] font-medium">
                {axeResult.violations.map((v) => (
                  <li key={v.id}>
                    <code className="font-bold">{v.id}</code>: {v.help}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-3 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditableCode(originalHtml)}
              className="rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-900 hover:bg-red-50"
            >
              Load Original Broken
            </button>
            <button
              type="button"
              onClick={() => setEditableCode(defaultSuggestedCode)}
              className="rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-bold text-ink hover:bg-page"
            >
              Reset to AI Suggestion
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="rounded-xl bg-forest px-3.5 py-1.5 text-xs font-bold text-[var(--color-btn-fg)] hover:bg-forest-mid shadow-xs"
            >
              {copied ? 'Copied!' : 'Copy Code'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
