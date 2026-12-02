import { useEffect, useMemo, useRef, useState } from 'react';
import api from '../api/axios';
import {
  IMPACT_LABELS,
  PRIORITY_COLORS,
  PRIORITY_LABELS,
  PRIORITY_ORDER,
  describeWarnings,
  impactBadge,
  priorityBadge,
  priorityInfo,
  sortFindings,
} from '../utils/findings';
import { saveDefect, getDefects } from '../utils/defects';
import { copyText, downloadTextFile } from '../utils/clipboard';
import ScreenReaderWidget from './ScreenReaderWidget';
import { verifyFixWithAxe } from '../utils/fixVerifier';

const REASONS = [
  ['WRONG_FIX', 'The fix is wrong'],
  ['NOT_APPLICABLE', 'It does not apply to my page'],
  ['TOO_VAGUE', 'Too vague to act on'],
  ['CODE_DOES_NOT_WORK', 'The example code does not work'],
  ['OTHER', 'Something else'],
];

const CHANGE_BADGES = {
  NEW: ['New since the previous scan', 'bg-[#fee4e2] text-[#912018]'],
  WORSE: ['More elements than the previous scan', 'bg-[#fee4e2] text-[#912018]'],
  IMPROVED: ['Fewer elements than the previous scan', 'bg-green-100 text-green-900'],
  SAME: ['Still present', 'bg-slate-100 text-slate-800'],
};

// Lets the user say whether the explanation / fix was useful.
function Feedback({ finding, isAi }) {
  const [saved, setSaved] = useState(finding.explanation?.myFeedback || null);
  const [editing, setEditing] = useState(false);
  const [reason, setReason] = useState('');
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const send = async (rating) => {
    setBusy(true);
    setError('');
    try {
      const res = await api.post(`/findings/${finding.id}/feedback`, {
        rating,
        ...(rating === 'NOT_HELPFUL' && reason ? { reason } : {}),
        ...(comment.trim() ? { comment: comment.trim() } : {}),
      });
      setSaved(res.data.feedback);
      setEditing(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save your rating. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const btn = 'min-h-10 rounded-[10px] border border-line bg-white px-4 text-[13px] font-semibold hover:bg-page disabled:opacity-60';

  return (
    <div className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-line">
      <p className="font-bold">Was this {isAi ? 'AI suggestion' : 'guidance'} helpful?</p>
      <p className="mt-0.5 text-[12px] text-muted">Your rating helps us check how good the suggestions really are. Try the fix, scan again, and see if the issue is gone.</p>

      {saved && !editing ? (
        <p role="status" className="mt-3 text-[13px]">
          Thanks! You rated this <b>{saved.rating === 'HELPFUL' ? 'helpful' : 'not helpful'}</b>.{' '}
          <button type="button" onClick={() => setEditing(true)} className="font-semibold text-brand underline">Change</button>
        </p>
      ) : (
        <div className="mt-3">
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => send('HELPFUL')} className={btn}>Helpful</button>
            <button type="button" disabled={busy} aria-expanded={reason !== ''} onClick={() => setReason((r) => (r === null || r === '' ? 'WRONG_FIX' : r))} className={btn}>Not Helpful</button>
          </div>
          {reason !== '' && reason !== null && (
            <div className="mt-3 space-y-2">
              <label className="block text-[13px] font-semibold">
                What was wrong?
                <select value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 block h-10 w-full max-w-sm rounded-[10px] border border-line bg-white px-2 font-normal">
                  {REASONS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                </select>
              </label>
              <label className="block text-[13px] font-semibold">
                Comment (optional)
                <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} rows={2} className="mt-1 block w-full rounded-[10px] border border-line bg-white p-2 font-normal" />
              </label>
              <button type="button" disabled={busy} onClick={() => send('NOT_HELPFUL')} className="min-h-10 rounded-[10px] bg-brand px-4 text-[13px] font-semibold text-[var(--color-btn-fg)] hover:bg-forest-mid disabled:opacity-60">
                {busy ? 'Saving...' : 'Send rating'}
              </button>
            </div>
          )}
          {error && <p role="alert" className="mt-2 text-[13px] text-[#912018]">{error}</p>}
        </div>
      )}
    </div>
  );
}

function AiFixVerifierBadge({ code, ruleId }) {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const previewRef = useRef(null);

  useEffect(() => {
    let active = true;
    if (!code) return;
    setLoading(true);
    verifyFixWithAxe(code, ruleId, { hostElement: previewRef.current })
      .then((res) => {
        if (active) {
          setResult(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setResult({ verified: false, message: err.message });
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [code, ruleId]);

  if (!code) return null;

  return (
    <div className="mt-2 space-y-2 rounded-xl border border-line bg-page p-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              loading
                ? 'bg-slate-400 animate-pulse'
                : result?.verified
                  ? 'bg-emerald-600'
                  : 'bg-amber-600'
            }`}
          />
          <span className="font-bold text-ink">
            {loading
              ? 'Verifying fix with axe-core...'
              : result?.verified
                ? 'Verified Fix (Passed axe-core check)'
                : 'Unverified Fix (Review Required)'}
          </span>
        </div>
        <span className="font-mono text-[10px] text-muted">
          {result?.verified
            ? 'Zero violations detected'
            : result?.message || 'Manual review advised'}
        </span>
      </div>
      <div
        ref={previewRef}
        className="max-h-24 overflow-auto rounded-lg border border-line bg-white p-2"
      />
    </div>
  );
}

export function ScanWarnings({ warnings }) {
  const messages = describeWarnings(warnings);
  if (messages.length === 0) return null;
  return (
    <div role="note" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-[13px] text-amber-900">
      <p className="font-bold">Completed with notes</p>
      <ul className="mt-1 list-disc space-y-1 pl-5">
        {messages.map((m) => <li key={m}>{m}</li>)}
      </ul>
    </div>
  );
}

function Section({ label, children }) {
  return (
    <div className="mt-4 first:mt-0">
      <h5 className="text-[11px] font-bold uppercase tracking-widest text-muted">{label}</h5>
      <div className="mt-1.5 whitespace-pre-line leading-relaxed">{children}</div>
    </div>
  );
}

/**
 * Affected Elements section meeting all requirements:
 * 1. Displays total affected count clearly.
 * 2. Initially displays 5 elements for a compact UI.
 * 3. Functional dynamic "Show all {count} elements" button.
 * 4. Displays all available elements when expanded.
 * 5. Functional "Show less" button to collapse back to 5.
 * 6. Preserves CSS selectors and HTML snippets.
 * 7. Element highlight and marker toggle + copy selector tool.
 * 8. Gracefully handles empty and large element counts.
 */
function AffectedElementsList({ finding, nodes = [] }) {
  const [expanded, setExpanded] = useState(false);
  const [highlightedId, setHighlightedId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const INITIAL_LIMIT = 5;
  const totalCount = finding.nodeCount ?? nodes.length;
  const availableCount = nodes.length;
  const displayedNodes = expanded ? nodes : nodes.slice(0, INITIAL_LIMIT);
  const hasMore = availableCount > INITIAL_LIMIT;

  const handleCopy = async (id, selector) => {
    const ok = await copyText(selector);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const toggleHighlight = (id) => {
    setHighlightedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="mt-5 border-t border-line/70 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <h5 className="text-[11px] font-bold uppercase tracking-widest text-muted">
            Affected elements
          </h5>
          <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-800 ring-1 ring-slate-200">
            Total: {totalCount} {totalCount === 1 ? 'element' : 'elements'}
          </span>
          {totalCount > availableCount && (
            <span className="text-[11px] text-muted">
              ({availableCount} captured of {totalCount} total)
            </span>
          )}
        </div>
        {hasMore && (
          <span className="text-[12px] text-muted font-medium">
            {expanded ? `Showing all ${availableCount}` : `Showing 5 of ${totalCount}`}
          </span>
        )}
      </div>

      {availableCount === 0 ? (
        <p className="rounded-xl border border-dashed border-line bg-page p-3.5 text-center text-[12px] text-muted italic">
          No specific element details were captured for this finding.
        </p>
      ) : (
        <>
          <ul className={`space-y-2.5 ${expanded && availableCount > 10 ? 'max-h-[520px] overflow-y-auto pr-1' : ''}`}>
            {displayedNodes.map((n, idx) => {
              const nodeKey = n.id ?? n.ordinal ?? idx;
              const isHighlighted = highlightedId === nodeKey;
              return (
                <li
                  key={nodeKey}
                  className={`rounded-xl bg-white p-3.5 ring-1 transition-all ${
                    isHighlighted
                      ? 'ring-2 ring-brand bg-brand/[0.03] shadow-md'
                      : 'ring-line hover:ring-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                        <span className="inline-flex items-center rounded-md bg-page px-2 py-0.5 font-mono text-[11px] font-bold text-ink ring-1 ring-line">
                          #{(n.ordinal ?? idx) + 1}
                        </span>
                        {n.tag && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-800">
                            &lt;{n.tag}&gt;
                          </span>
                        )}
                        {n.role && (
                          <span className="text-[11px] text-muted">
                            role: <code className="font-mono text-ink font-semibold">{n.role}</code>
                          </span>
                        )}
                        {n.isInteractive && (
                          <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                            interactive
                          </span>
                        )}
                        {n.landmark && (
                          <span className="text-[11px] text-muted">
                            landmark: <code className="font-mono text-ink">{n.landmark}</code>
                          </span>
                        )}
                      </div>

                      <div className="mt-1">
                        <code className="break-all font-semibold text-ink text-[13px] select-all">
                          {n.selector}
                        </code>
                      </div>

                      {n.htmlSnippet && (
                        <div className="mt-2">
                          <pre className="overflow-x-auto rounded-lg bg-page p-2.5 font-mono text-[12px] text-slate-700 ring-1 ring-line/60 whitespace-pre-wrap break-all">
                            <code>{n.htmlSnippet}</code>
                          </pre>
                        </div>
                      )}

                      {/* Screen reader audio preview tool */}
                      <ScreenReaderWidget node={n} finding={finding} />

                      {n.failureSummary && (
                        <p className="mt-2 text-[12px] text-amber-900 bg-amber-50/70 p-2 rounded-md border border-amber-200/50">
                          {n.failureSummary}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                      <button
                        type="button"
                        title="Copy CSS Selector"
                        onClick={() => handleCopy(nodeKey, n.selector)}
                        className="rounded-lg border border-line bg-page px-2 py-1 text-[11px] font-semibold text-ink hover:bg-white hover:shadow-xs transition-all"
                      >
                        {copiedId === nodeKey ? '✓ Copied' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        title={isHighlighted ? 'Clear highlight' : 'Highlight element marker'}
                        onClick={() => toggleHighlight(nodeKey)}
                        className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition-all ${
                          isHighlighted
                            ? 'bg-brand text-[var(--color-btn-fg)] shadow-xs'
                            : 'border border-line bg-page text-muted hover:text-ink hover:bg-white'
                        }`}
                      >
                        {isHighlighted ? 'Highlighted' : 'Highlight'}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {hasMore && (
            <div className="mt-3">
              {!expanded ? (
                <button
                  type="button"
                  onClick={() => setExpanded(true)}
                  className="flex items-center justify-center gap-1.5 w-full rounded-xl border border-line bg-white py-2.5 text-[13px] font-bold text-brand hover:bg-page transition-colors shadow-xs"
                >
                  <span>Show all {availableCount} elements</span>
                  <span aria-hidden="true">▼</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  className="flex items-center justify-center gap-1.5 w-full rounded-xl border border-line bg-white py-2.5 text-[13px] font-bold text-muted hover:text-ink hover:bg-page transition-colors shadow-xs"
                >
                  <span>Show less</span>
                  <span aria-hidden="true">▲</span>
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function estimateFixMinutes(finding) {
  const prio = finding.prediction?.priority;
  const count = finding.nodeCount || 1;
  if (prio === 'HIGH' || count > 5) return 25;
  if (prio === 'MEDIUM' || count > 1) return 15;
  return 10;
}

function IssueExportModal({ finding, scannedUrl, priorityInfo: p, fixMins, onClose }) {
  const [format, setFormat] = useState('github');
  const [copied, setCopied] = useState(false);

  const nodes = finding.nodes || [];
  const ex = finding.explanation;
  const isAi = ex?.source === 'LLM';
  const wcagList = (finding.wcag || []).map((w) => `WCAG ${w.criterion} (${w.level || 'AA'})`).join(', ') || 'WCAG 2.1 AA';
  const impactText = IMPACT_LABELS[finding.axeImpact] || 'Unknown';
  const fixSummary = isAi && ex?.suggestedFix ? ex.suggestedFix : finding.help;
  const urlLine = scannedUrl || 'Scanned target page';

  const githubMarkdown = [
    `## [Accessibility] ${finding.help || finding.description}`,
    `- **URL:** ${urlLine}`,
    `- **Rule ID:** \`${finding.ruleId}\``,
    `- **Priority:** ${p.label} | **Impact:** ${impactText}`,
    `- **Standards:** ${wcagList}`,
    `- **Estimated Fix Effort:** ~${fixMins} minutes (${finding.nodeCount} element${finding.nodeCount === 1 ? '' : 's'})`,
    `- **Target Selector:** \`${nodes[0]?.selector || 'N/A'}\``,
    '',
    `### Root Cause`,
    `${ex?.explanation || finding.description}`,
    '',
    `### Recommended Fix`,
    `${fixSummary}`,
    ex?.exampleCode ? `\n\`\`\`html\n${ex.exampleCode}\n\`\`\`` : '',
  ].filter(Boolean).join('\n');

  const jiraMarkup = [
    `h3. [Accessibility] ${finding.help || finding.description}`,
    `*URL:* ${urlLine}`,
    `*Rule ID:* {{${finding.ruleId}}}`,
    `*Priority:* ${p.label} | *Impact:* ${impactText}`,
    `*Standards:* ${wcagList}`,
    `*Estimated Fix Effort:* ~${fixMins} minutes (${finding.nodeCount} element${finding.nodeCount === 1 ? '' : 's'})`,
    `*Target Selector:* {{${nodes[0]?.selector || 'N/A'}}}`,
    '',
    `h4. Root Cause`,
    `${ex?.explanation || finding.description}`,
    '',
    `h4. Recommended Fix`,
    `${fixSummary}`,
    ex?.exampleCode ? `\n{code:html}\n${ex.exampleCode}\n{code}` : '',
  ].filter(Boolean).join('\n');

  const activeText = format === 'github' ? githubMarkdown : jiraMarkup;
  const filename = format === 'github' ? `github-issue-${finding.ruleId}.md` : `jira-ticket-${finding.ruleId}.txt`;

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleCopy = async () => {
    const ok = await copyText(activeText);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleDownload = () => {
    downloadTextFile(filename, activeText, format === 'github' ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8');
  };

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
        aria-labelledby={`export-issue-title-${finding.id}`}
        className="w-full max-w-2xl overflow-hidden rounded-3xl border border-line bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">{finding.ruleId}</p>
            <h3 id={`export-issue-title-${finding.id}`} className="text-base font-bold text-ink">
              Export Jira / GitHub Issue
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close issue export dialog"
            className="rounded-lg border border-line bg-page px-3 py-1.5 text-xs font-bold text-ink hover:bg-cream-deep"
          >
            Close
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-page px-5 py-3">
          <div className="flex gap-1.5" role="tablist" aria-label="Issue export format">
            <button
              type="button"
              role="tab"
              aria-selected={format === 'github'}
              onClick={() => { setFormat('github'); setCopied(false); }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                format === 'github'
                  ? 'bg-forest text-[var(--color-btn-fg)] shadow-xs'
                  : 'border border-line bg-white text-muted hover:text-ink'
              }`}
            >
              GitHub Issue (Markdown)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={format === 'jira'}
              onClick={() => { setFormat('jira'); setCopied(false); }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                format === 'jira'
                  ? 'bg-forest text-[var(--color-btn-fg)] shadow-xs'
                  : 'border border-line bg-white text-muted hover:text-ink'
              }`}
            >
              Jira Ticket (Wiki)
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-bold text-ink shadow-xs hover:bg-cream-deep"
            >
              {copied ? 'Copied' : 'Copy Ticket'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="rounded-full bg-forest px-3.5 py-1.5 text-xs font-bold text-[var(--color-btn-fg)] shadow-xs hover:bg-forest-mid"
            >
              Download {format === 'github' ? '.md' : '.txt'}
            </button>
          </div>
        </div>

        <div className="p-5">
          <pre
            tabIndex={0}
            aria-label={format === 'github' ? 'GitHub Markdown issue payload' : 'Jira Wiki issue payload'}
            className="max-h-80 overflow-x-auto rounded-2xl bg-[var(--color-panel-dark)] p-4 font-mono text-xs text-[var(--color-panel-dark-fg)] whitespace-pre-wrap"
          >
            <code>{activeText}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}

function FindingItem({ finding, pinNumber, aiDisclaimer, startOpen, projectId, scannedUrl, focusedFindingId }) {
  const [open, setOpen] = useState(startOpen);
  const [defectTracked, setDefectTracked] = useState(() =>
    getDefects(projectId).some((d) => d.findingId === finding.id)
  );
  const [showExportModal, setShowExportModal] = useState(false);
  const itemAnchorId = `finding-${finding.id}`;
  const panelId = `finding-panel-${finding.id}`;
  const p = priorityInfo(finding.prediction);
  const ex = finding.explanation;
  const isAi = ex?.source === 'LLM';
  const nodes = finding.nodes || [];
  const scannerFixes = [...new Set(nodes.map((n) => n.failureSummary).filter(Boolean))].slice(0, 3);
  const color = PRIORITY_COLORS[finding.prediction?.priority] || PRIORITY_COLORS.NONE;
  const fixMins = estimateFixMinutes(finding);

  useEffect(() => {
    if (focusedFindingId === finding.id) {
      setOpen(true);
    }
  }, [focusedFindingId, finding.id]);

  const handleTrackDefect = (e) => {
    e.stopPropagation();
    saveDefect({
      projectId: projectId || null,
      findingId: finding.id,
      ruleId: finding.ruleId,
      description: finding.description,
      priority: finding.prediction?.priority || 'MEDIUM',
      severity: finding.axeImpact || 'MODERATE',
      affectedCount: finding.nodeCount,
      selector: nodes[0]?.selector || null,
      htmlSnippet: nodes[0]?.htmlSnippet || null,
      expectedResult: 'Element should fully comply with WCAG criteria and accessibility standards.',
      actualResult: finding.help || finding.description,
      status: 'OPEN',
      notes: isAi && ex?.suggestedFix ? `AI Suggested Fix: ${ex.suggestedFix.slice(0, 200)}...` : '',
    });
    setDefectTracked(true);
  };

  return (
    <li id={itemAnchorId} className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm scroll-mt-20 transition-all hover:border-slate-300" style={{ borderLeft: `6px solid ${color}` }}>
      <h4 className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((v) => !v)}
          className="flex w-full items-start gap-3 p-4 text-left hover:bg-page focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
        >
          {pinNumber && (
            <span
              title={`Visual Violation Pin #${pinNumber}`}
              className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black text-white shadow-xs"
              style={{ backgroundColor: color }}
            >
              {pinNumber}
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-bold leading-snug text-ink">{finding.help || finding.description}</span>
            <span className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${priorityBadge(finding.prediction?.priority)}`}>
                {p.source === 'NONE' ? 'Not prioritised' : `${p.label} priority${p.source === 'FALLBACK' ? ' (estimated)' : ''}`}
              </span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${impactBadge}`}>
                Scanner impact: {IMPACT_LABELS[finding.axeImpact] || 'Unknown'}
              </span>
              {(finding.wcag || []).map((c) => (
                <span key={c.criterion} className="rounded-full border border-[#143528]/15 bg-[#f2ead9] px-2.5 py-0.5 text-xs font-semibold text-forest">
                  WCAG {c.criterion}{c.level ? ` (${c.level})` : ''}
                </span>
              ))}
              {finding.change && CHANGE_BADGES[finding.change.change] && (
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${CHANGE_BADGES[finding.change.change][1]}`}>
                  {CHANGE_BADGES[finding.change.change][0]}
                  {finding.change.change === 'IMPROVED' || finding.change.change === 'WORSE' ? ` (was ${finding.change.previousNodeCount})` : ''}
                </span>
              )}
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                ~{fixMins} min fix
              </span>
              <code className="text-[12px] text-muted">{finding.ruleId}</code>
            </span>
          </span>
          <span className="shrink-0 text-right text-[13px] text-muted">
            <b className="block text-lg text-ink">{finding.nodeCount}</b>
            element{finding.nodeCount === 1 ? '' : 's'}
            <span aria-hidden="true" className="block">{open ? '▲' : '▼'}</span>
          </span>
        </button>
      </h4>

      {open && (
        <div id={panelId} className="border-t border-line bg-[#fbfbfe] p-4 text-[13px]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line/60 pb-3">
            <span className="text-xs font-semibold text-muted">Issue Details &amp; Remediation</span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowExportModal(true);
                }}
                className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-bold text-ink shadow-xs hover:bg-page transition-colors"
              >
                Export Jira / GitHub Issue
              </button>
              <button
                type="button"
                onClick={handleTrackDefect}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold shadow-xs transition-colors ${
                  defectTracked
                    ? 'border-forest/30 bg-cream-deep text-forest'
                    : 'border-line bg-white text-ink hover:bg-page'
                }`}
              >
                {defectTracked ? '✓ Defect Tracked in QA' : '+ Track as QA Defect'}
              </button>
            </div>
          </div>

          <Section label={isAi ? 'What is wrong (AI explanation)' : 'What is wrong'}>
            {ex?.explanation || finding.description}
          </Section>

          {isAi && ex.userImpact && <Section label="Who this affects">{ex.userImpact}</Section>}

          <Section label={isAi ? 'How to fix (AI suggestion)' : 'How to fix (from axe-core)'}>
            {isAi && ex.suggestedFix
              ? ex.suggestedFix
              : scannerFixes.length
                ? scannerFixes.join('\n\n')
                : finding.help}
          </Section>

          {isAi && ex.exampleCode && (
            <Section label="Example of corrected code">
              <pre className="overflow-x-auto rounded-xl bg-navy p-3 text-[12px] text-white"><code>{ex.exampleCode}</code></pre>
              <AiFixVerifierBadge code={ex.exampleCode} ruleId={finding.ruleId} />
            </Section>
          )}

          {/* AI representative example callout */}
          {isAi && (
            <div className="mt-3.5 flex items-start gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-[12px] text-indigo-900">
              <span className="mt-0.5 rounded bg-indigo-200/80 px-1.5 py-0.2 font-mono text-[10px] font-bold text-indigo-900 shrink-0">NOTE</span>
              <p>
                <b>Representative fix</b> for <code className="text-brand">{finding.ruleId}</code> —
                each of the <b>{finding.nodeCount} element{finding.nodeCount === 1 ? '' : 's'}</b> may need individual review.
                <span className="ml-1 font-semibold text-[#912018]">Not a one-click fix.</span>
              </p>
            </div>
          )}

          <p className="mt-4 rounded-xl bg-white p-3 text-[12px] text-muted ring-1 ring-line">
            {isAi
              ? aiDisclaimer
              : 'AI-written fixes are not available for this issue. The guidance above comes from axe-core itself.'}{' '}
            {p.source === 'ML' && `Priority predicted by the ML model${p.version ? ` (version ${p.version})` : ''}. `}
            {p.source === 'FALLBACK' && 'Priority is estimated from the scanner impact level; it is not an ML prediction. '}
            {p.dev && <b>This is a development model and has not been validated. </b>}
          </p>

          {ex && <Feedback finding={finding} isAi={isAi} />}

          {/* Affected Elements section with full dynamic expand/collapse and highlighting */}
          <AffectedElementsList finding={finding} nodes={nodes} />

          {finding.helpUrl && (
            <p className="mt-4">
              <a href={finding.helpUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand underline">
                Read the rule documentation (opens in a new tab)
              </a>
            </p>
          )}
        </div>
      )}

      {showExportModal && (
        <IssueExportModal
          finding={finding}
          scannedUrl={scannedUrl}
          priorityInfo={p}
          fixMins={fixMins}
          onClose={() => setShowExportModal(false)}
        />
      )}
    </li>
  );
}

export default function FindingsView({ data, projectId, scannedUrl = '', focusedFindingId = null }) {
  const { summary, findings, aiDisclaimer, disclaimer } = data;
  const [filter, setFilter] = useState('ALL');
  const [impactFilter, setImpactFilter] = useState('ALL');
  const [wcagFilter, setWcagFilter] = useState('ALL');
  const [ruleFilter, setRuleFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [query, setQuery] = useState('');
  const fallbackCount = (summary.prioritySources || {}).FALLBACK_AXE_IMPACT || 0;

  const facets = useMemo(() => {
    const criteria = new Set();
    const rules = new Set();
    const categories = new Set();
    for (const f of findings) {
      if (f.ruleId) rules.add(f.ruleId);
      for (const w of f.wcag || []) if (w.criterion) criteria.add(w.criterion);
      const cats = Array.isArray(f.tags) ? f.tags.filter((t) => typeof t === 'string' && t.startsWith('cat.')).map((t) => t.slice(4)) : [];
      if (cats.length > 0) cats.forEach((c) => categories.add(c));
      else categories.add('general');
    }
    return {
      criteria: [...criteria].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
      rules: [...rules].sort(),
      categories: [...categories].sort(),
    };
  }, [findings]);

  const sorted = useMemo(() => sortFindings(findings), [findings]);
  const visible = sorted.filter((f) => {
    if (filter !== 'ALL' && (f.prediction?.priority || 'NONE') !== filter) return false;
    if (impactFilter !== 'ALL' && (f.axeImpact || 'UNKNOWN') !== impactFilter) return false;
    if (wcagFilter !== 'ALL' && !(f.wcag || []).some((w) => w.criterion === wcagFilter)) return false;
    if (ruleFilter !== 'ALL' && f.ruleId !== ruleFilter) return false;
    if (categoryFilter !== 'ALL') {
      const cats = Array.isArray(f.tags) ? f.tags.filter((t) => typeof t === 'string' && t.startsWith('cat.')).map((t) => t.slice(4)) : [];
      const effective = cats.length > 0 ? cats : ['general'];
      if (!effective.includes(categoryFilter)) return false;
    }
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const matchRule = `${f.ruleId} ${f.help || ''} ${f.description}`.toLowerCase().includes(q);
    if (matchRule) return true;
    // Also match inside selectors or html snippets of affected elements
    const matchNodes = (f.nodes || []).some(
      (n) => (n.selector && n.selector.toLowerCase().includes(q)) || (n.htmlSnippet && n.htmlSnippet.toLowerCase().includes(q))
    );
    return matchNodes;
  });

  const chips = [['ALL', 'All', summary.total], ...PRIORITY_ORDER.map((k) => [k, PRIORITY_LABELS[k], summary.byPriority?.[k] || 0])];

  const totalAffectedInVisible = visible.reduce((acc, f) => acc + (f.nodeCount || 0), 0);

  return (
    <div>
      {fallbackCount > 0 && (
        <p role="note" className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-[13px] text-amber-900">
          {fallbackCount === summary.total ? 'All priorities' : `${fallbackCount} of ${summary.total} priorities`} are estimated from the
          scanner's impact level because the ML model was not used. They are not ML predictions.
        </p>
      )}

      {summary.total === 0 ? (
        <div className="rounded-2xl border border-line bg-white p-6 text-center">
          <p className="text-base font-bold">No violations found by the selected rules</p>
          <p className="mx-auto mt-1 max-w-md text-[13px] text-muted">
            This only means the selected automated rules found nothing on this page. It does not mean the page is fully accessible:
            automated tools cannot check everything. Try a page with known problems to see findings.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div role="group" aria-label="Filter by priority" className="flex flex-wrap gap-1.5">
              {chips.map(([key, text, n]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={filter === key}
                  onClick={() => setFilter(key)}
                  className={`min-h-9 rounded-full border px-3 text-[13px] font-semibold transition-colors ${
                    filter === key ? 'border-brand bg-brand text-[var(--color-btn-fg)]' : 'border-line bg-white hover:bg-page'
                  }`}
                >
                  {text} <span className="opacity-70">{n}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="impact-select" className="text-xs font-semibold text-muted">Impact:</label>
              <select
                id="impact-select"
                value={impactFilter}
                onChange={(e) => setImpactFilter(e.target.value)}
                className="h-9 rounded-full border border-line bg-white px-3 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
              >
                <option value="ALL">All Impacts</option>
                {Object.entries(IMPACT_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>{label}</option>
                ))}
              </select>

              <label htmlFor="wcag-select" className="text-xs font-semibold text-muted">WCAG:</label>
              <select
                id="wcag-select"
                value={wcagFilter}
                onChange={(e) => setWcagFilter(e.target.value)}
                className="h-9 rounded-full border border-line bg-white px-3 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
              >
                <option value="ALL">All WCAG</option>
                {facets.criteria.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              <label htmlFor="rule-select" className="text-xs font-semibold text-muted">Rule:</label>
              <select
                id="rule-select"
                value={ruleFilter}
                onChange={(e) => setRuleFilter(e.target.value)}
                className="h-9 max-w-[160px] rounded-full border border-line bg-white px-3 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
              >
                <option value="ALL">All Rules</option>
                {facets.rules.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>

              <label htmlFor="category-select" className="text-xs font-semibold text-muted">Category:</label>
              <select
                id="category-select"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-9 rounded-full border border-line bg-white px-3 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
              >
                <option value="ALL">All Categories</option>
                {facets.categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <label className="ml-auto block">
              <span className="sr-only">Search findings</span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search rule, selector, HTML..."
                className="h-9 w-full min-w-[220px] rounded-full border border-line bg-white px-4 text-[13px] focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
              />
            </label>
          </div>

          <div className="mt-2.5 flex items-center justify-between text-xs text-muted">
            <span>
              Showing <b>{visible.length}</b> of <b>{summary.total}</b> findings ({totalAffectedInVisible} total affected elements)
            </span>
            {(filter !== 'ALL' || impactFilter !== 'ALL' || wcagFilter !== 'ALL' || ruleFilter !== 'ALL' || categoryFilter !== 'ALL' || query) && (
              <button
                type="button"
                onClick={() => {
                  setFilter('ALL');
                  setImpactFilter('ALL');
                  setWcagFilter('ALL');
                  setRuleFilter('ALL');
                  setCategoryFilter('ALL');
                  setQuery('');
                }}
                className="text-brand hover:underline font-semibold"
              >
                Reset filters
              </button>
            )}
          </div>

          {visible.length === 0 ? (
            <p className="mt-4 rounded-xl border border-line bg-page p-6 text-center text-muted">
              No findings match these filters.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {visible.map((f, i) => (
                <FindingItem
                  key={f.id}
                  finding={f}
                  pinNumber={i + 1}
                  aiDisclaimer={aiDisclaimer}
                  startOpen={i === 0 && filter === 'ALL' && impactFilter === 'ALL' && !query}
                  projectId={projectId}
                  scannedUrl={scannedUrl}
                  focusedFindingId={focusedFindingId}
                />
              ))}
            </ul>
          )}
        </>
      )}

      <p className="mt-4 text-[12px] text-muted">{disclaimer}</p>
    </div>
  );
}
