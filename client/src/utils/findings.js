export const PRIORITY_ORDER = ['HIGH', 'MEDIUM', 'LOW'];
export const PRIORITY_LABELS = { HIGH: 'High', MEDIUM: 'Medium', LOW: 'Low' };
export const IMPACT_LABELS = { CRITICAL: 'Critical', SERIOUS: 'Serious', MODERATE: 'Moderate', MINOR: 'Minor' };
const IMPACT_RANK = { CRITICAL: 0, SERIOUS: 1, MODERATE: 2, MINOR: 3 };

// Colour is never the only signal: every badge also carries a text label.
export const priorityBadge = (priority) =>
  ({
    HIGH: 'bg-[#fee4e2] text-[#912018]',
    MEDIUM: 'bg-amber-100 text-amber-900',
    LOW: 'bg-slate-100 text-slate-800',
  })[priority] || 'bg-slate-100 text-slate-700';

export const impactBadge = 'border border-line bg-white text-ink';

/** Where a priority came from, so a fallback is never shown as an ML prediction. */
export function priorityInfo(prediction) {
  if (!prediction) return { label: 'Not prioritised', source: 'NONE', dev: false, version: null };
  const dev = typeof prediction.modelVersion === 'string' && prediction.modelVersion.endsWith('+dev');
  return {
    label: PRIORITY_LABELS[prediction.priority] || 'Not prioritised',
    source: prediction.source === 'ML' ? 'ML' : 'FALLBACK',
    dev,
    version: prediction.modelVersion || null,
  };
}

export function sortFindings(findings) {
  const rank = (f) => {
    const i = PRIORITY_ORDER.indexOf(f.prediction?.priority);
    return i === -1 ? PRIORITY_ORDER.length : i;
  };
  return [...findings].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      (IMPACT_RANK[a.axeImpact] ?? 9) - (IMPACT_RANK[b.axeImpact] ?? 9) ||
      a.ruleId.localeCompare(b.ruleId)
  );
}

export const PRIORITY_COLORS = { HIGH: '#d92d20', MEDIUM: '#f79009', LOW: '#2e90fa', NONE: '#98a2b3' };
export const IMPACT_COLORS = { CRITICAL: '#b42318', SERIOUS: '#d92d20', MODERATE: '#f79009', MINOR: '#2e90fa' };
export const OUTCOME_COLORS = { Passed: '#12b76a', Violated: '#d92d20', 'Needs review': '#f79009', 'Not applicable': '#cbd0e1' };
const PRINCIPLES = { 1: 'Perceivable', 2: 'Operable', 3: 'Understandable', 4: 'Robust' };

/** How many issues fall under each WCAG principle (the first digit of the criterion, e.g. 1.4.3 -> Perceivable). */
export function principleCounts(findings) {
  const counts = { Perceivable: 0, Operable: 0, Understandable: 0, Robust: 0, 'Best practice': 0 };
  for (const f of findings) {
    const names = new Set((f.wcag || []).map((c) => PRINCIPLES[String(c.criterion)[0]]).filter(Boolean));
    if (names.size === 0) counts['Best practice'] += 1;
    names.forEach((n) => { counts[n] += 1; });
  }
  return Object.entries(counts).map(([name, count]) => ({ name, count }));
}

/** Calculate an overall Accessibility Health Score (0-100) and grade based on findings and rules */
export function calculateHealthScore(findings = [], axe = null) {
  if (!findings || findings.length === 0) {
    if (axe && axe.passed > 0) return { score: 100, grade: 'A', status: 'Excellent', color: '#12b76a' };
    return { score: 100, grade: 'A', status: 'Clean', color: '#12b76a' };
  }
  let penalties = 0;
  for (const f of findings) {
    const impact = f.axeImpact || 'MODERATE';
    const weight = impact === 'CRITICAL' ? 14 : impact === 'SERIOUS' ? 8 : impact === 'MODERATE' ? 4 : 2;
    const nodeMultiplier = Math.min(2.5, 1 + Math.log10(Math.max(1, f.nodeCount || 1)));
    penalties += weight * nodeMultiplier;
  }
  const score = Math.max(0, Math.round(100 - penalties));
  let grade = 'F';
  let status = 'Critical issues';
  let color = '#d92d20';
  if (score >= 90) { grade = 'A'; status = 'Excellent'; color = '#12b76a'; }
  else if (score >= 80) { grade = 'B'; status = 'Good'; color = '#12b76a'; }
  else if (score >= 70) { grade = 'C'; status = 'Acceptable'; color = '#f79009'; }
  else if (score >= 50) { grade = 'D'; status = 'Needs Improvement'; color = '#f79009'; }

  return { score, grade, status, color };
}

const LLM_REASONS = {
  LLM_NOT_CONFIGURED: 'no Gemini API key is set on the server (GEMINI_API_KEY in server/.env)',
  LLM_AUTH_FAILED: 'the Gemini API key was rejected',
  LLM_RATE_LIMITED: 'the Gemini rate limit was reached',
  LLM_TIMEOUT: 'Gemini took too long to answer',
  LLM_UNAVAILABLE: 'Gemini could not be reached',
  LLM_HTTP_ERROR: 'Gemini returned an error',
  LLM_BAD_RESPONSE: 'Gemini returned an answer that failed our safety checks',
  LLM_BLOCKED: 'Gemini declined to answer',
  LLM_BUDGET_EXCEEDED: 'the time budget for explanations ran out',
};

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function describeWarnings(warnings) {
  if (!Array.isArray(warnings)) return [];
  const messages = [];
  for (const w of warnings) {
    switch (w?.code) {
      case 'ML_FALLBACK_USED':
        messages.push(`The priority model was unavailable, so priority for ${plural(w.count ?? 0, 'issue')} is estimated from the scanner's impact level instead.`);
        break;
      case 'LLM_FALLBACK_USED':
        messages.push(
          `AI explanations were unavailable for ${plural(w.count ?? 0, 'issue')}${LLM_REASONS[w.reason] ? ` because ${LLM_REASONS[w.reason]}` : ''}. ` +
            "The scanner's own guidance is shown instead.",
        );
        break;
      case 'UNKNOWN_RULES':
        messages.push('Some selected rules are not supported by this scanner version and were skipped.');
        break;
      case 'CLASSIFICATION_FAILED':
        messages.push('Issue priorities could not be saved, so issues are shown without priority.');
        break;
      case 'EXPLANATION_FAILED':
        messages.push('AI explanations could not be saved, so the scanner descriptions are shown.');
        break;
      default:
        break;
    }
  }
  return messages;
}
