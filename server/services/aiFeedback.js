import { z } from 'zod';

export const FEEDBACK_REASONS = ['WRONG_FIX', 'NOT_APPLICABLE', 'TOO_VAGUE', 'CODE_DOES_NOT_WORK', 'OTHER'];

// Validates what a user sends when rating one explanation. Free text is trimmed and length-limited; it is only ever
// displayed as plain text (React escapes it), never executed or sent to the LLM.
export const feedbackSchema = z
  .object({
    rating: z.enum(['HELPFUL', 'NOT_HELPFUL'], { message: 'Rating must be HELPFUL or NOT_HELPFUL' }),
    reason: z.enum(FEEDBACK_REASONS, { message: 'Unknown reason' }).optional(),
    comment: z.string().trim().max(500, 'Comment is too long (500 characters max)').optional(),
  })
  .strict()
  .transform((v) => ({
    rating: v.rating,
    // A reason only makes sense for a negative rating.
    reason: v.rating === 'NOT_HELPFUL' ? (v.reason ?? null) : null,
    comment: v.comment ? v.comment : null,
  }));

const emptyBucket = () => ({ helpful: 0, notHelpful: 0 });

/** Turns raw feedback rows into the numbers shown on the Admin "AI quality" page. */
export function summariseFeedback(rows) {
  const out = {
    total: rows.length,
    helpful: 0,
    notHelpful: 0,
    helpfulRate: null,
    bySource: { LLM: emptyBucket(), AXE_FALLBACK: emptyBucket() },
    reasons: {},
    worstRules: [],
    recentComments: [],
  };
  const perRule = {};

  for (const r of rows) {
    const good = r.rating === 'HELPFUL';
    out[good ? 'helpful' : 'notHelpful'] += 1;
    const source = r.explanation?.source === 'LLM' ? 'LLM' : 'AXE_FALLBACK';
    out.bySource[source][good ? 'helpful' : 'notHelpful'] += 1;
    if (!good && r.reason) out.reasons[r.reason] = (out.reasons[r.reason] || 0) + 1;

    const ruleId = r.explanation?.finding?.ruleId;
    if (ruleId) {
      perRule[ruleId] ??= { ruleId, helpful: 0, notHelpful: 0 };
      perRule[ruleId][good ? 'helpful' : 'notHelpful'] += 1;
    }
  }

  out.helpfulRate = out.total ? out.helpful / out.total : null;
  out.worstRules = Object.values(perRule)
    .filter((x) => x.notHelpful > 0)
    .sort((a, b) => b.notHelpful - a.notHelpful || a.ruleId.localeCompare(b.ruleId))
    .slice(0, 8);
  out.recentComments = rows
    .filter((r) => r.comment)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 10)
    .map((r) => ({
      rating: r.rating,
      reason: r.reason ?? null,
      comment: r.comment,
      ruleId: r.explanation?.finding?.ruleId ?? null,
      createdAt: r.createdAt,
    }));
  return out;
}

/**
 * Compares this scan with the previous scan of the same project, rule by rule.
 * Rules are compared by id and element count (not by exact selectors), so fixing one of three elements shows as "improved".
 */
export function compareScans(current, previous, previousScanId) {
  if (!previousScanId) return { comparison: null, changes: {} };
  const before = new Map(previous.map((f) => [f.ruleId, f.nodeCount]));
  const nowIds = new Set(current.map((f) => f.ruleId));
  const changes = {};
  const counts = { new: 0, worse: 0, improved: 0, same: 0 };

  for (const f of current) {
    const prev = before.get(f.ruleId);
    let change;
    if (prev === undefined) change = 'NEW';
    else if (f.nodeCount > prev) change = 'WORSE';
    else if (f.nodeCount < prev) change = 'IMPROVED';
    else change = 'SAME';
    changes[f.ruleId] = { change, previousNodeCount: prev ?? null };
    counts[change.toLowerCase()] += 1;
  }

  const resolved = [...before.keys()].filter((id) => !nowIds.has(id)).sort();
  return { comparison: { previousScanId, resolved, ...counts }, changes };
}
