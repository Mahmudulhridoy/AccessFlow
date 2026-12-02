import { describe, it, expect } from 'vitest';
import { compareScans, feedbackSchema, summariseFeedback } from '../services/aiFeedback.js';

const row = (rating, source, ruleId, extra = {}) => ({
  rating, reason: null, comment: null, createdAt: '2026-11-18T10:00:00Z', explanation: { source, finding: { ruleId } }, ...extra,
});

describe('summariseFeedback', () => {
  it('returns zeros and a null rate when there is no feedback', () => {
    const s = summariseFeedback([]);
    expect(s.total).toBe(0);
    expect(s.helpfulRate).toBeNull();
    expect(s.worstRules).toEqual([]);
  });

  it('counts by rating, by source, by reason and ranks the worst rules', () => {
    const s = summariseFeedback([
      row('HELPFUL', 'LLM', 'image-alt'),
      row('NOT_HELPFUL', 'LLM', 'label', { reason: 'WRONG_FIX', comment: 'did not work' }),
      row('NOT_HELPFUL', 'LLM', 'label', { reason: 'TOO_VAGUE' }),
      row('NOT_HELPFUL', 'AXE_FALLBACK', 'link-name', { reason: 'WRONG_FIX' }),
    ]);
    expect(s).toMatchObject({ total: 4, helpful: 1, notHelpful: 3, helpfulRate: 0.25 });
    expect(s.bySource.LLM).toEqual({ helpful: 1, notHelpful: 2 });
    expect(s.bySource.AXE_FALLBACK).toEqual({ helpful: 0, notHelpful: 1 });
    expect(s.reasons).toEqual({ WRONG_FIX: 2, TOO_VAGUE: 1 });
    expect(s.worstRules[0]).toEqual({ ruleId: 'label', helpful: 0, notHelpful: 2 });
    expect(s.recentComments).toHaveLength(1);
  });
});

describe('feedbackSchema', () => {
  it('accepts a rating and trims the comment', () => {
    expect(feedbackSchema.parse({ rating: 'NOT_HELPFUL', reason: 'TOO_VAGUE', comment: '  hi ' }))
      .toEqual({ rating: 'NOT_HELPFUL', reason: 'TOO_VAGUE', comment: 'hi' });
  });
  it('rejects unknown ratings, unknown reasons, extra fields and long comments', () => {
    expect(feedbackSchema.safeParse({ rating: 'MEH' }).success).toBe(false);
    expect(feedbackSchema.safeParse({ rating: 'NOT_HELPFUL', reason: 'BECAUSE' }).success).toBe(false);
    expect(feedbackSchema.safeParse({ rating: 'HELPFUL', admin: true }).success).toBe(false);
    expect(feedbackSchema.safeParse({ rating: 'HELPFUL', comment: 'x'.repeat(501) }).success).toBe(false);
  });
});

describe('compareScans', () => {
  it('has no comparison without a previous scan', () => {
    expect(compareScans([{ ruleId: 'a', nodeCount: 1 }], [], null)).toEqual({ comparison: null, changes: {} });
  });
  it('classifies rules as new, worse, improved or same and lists resolved rules', () => {
    const { comparison, changes } = compareScans(
      [{ ruleId: 'a', nodeCount: 1 }, { ruleId: 'b', nodeCount: 5 }, { ruleId: 'c', nodeCount: 2 }, { ruleId: 'd', nodeCount: 1 }],
      [{ ruleId: 'a', nodeCount: 3 }, { ruleId: 'b', nodeCount: 2 }, { ruleId: 'c', nodeCount: 2 }, { ruleId: 'gone', nodeCount: 1 }],
      7,
    );
    expect(changes.a.change).toBe('IMPROVED');
    expect(changes.b.change).toBe('WORSE');
    expect(changes.c.change).toBe('SAME');
    expect(changes.d.change).toBe('NEW');
    expect(comparison).toEqual({ previousScanId: 7, resolved: ['gone'], new: 1, worse: 1, improved: 1, same: 1 });
  });
});
