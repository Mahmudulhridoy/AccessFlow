import { describe, it, expect } from 'vitest';
import { normalizeViolations, parseWcag, dedupeKey } from '../services/axeNormalize.js';

const violation = (over = {}) => ({
  id: 'image-alt', impact: 'critical', description: 'Images must have alternate text',
  help: 'Images must have alternate text', helpUrl: 'https://dequeuniversity.com/rules/axe/4.10/image-alt',
  tags: ['cat.text-alternatives', 'wcag2a', 'wcag111'],
  nodes: [{ target: ['img'], html: '<img src="a.png">', failureSummary: 'Fix any of the following', features: { tag: 'img', isInteractive: false, landmark: 'main' } }],
  ...over,
});

describe('axe normalisation', () => {
  it('parses WCAG criteria and level from axe tags', () => {
    expect(parseWcag(['wcag2aa', 'wcag143'])).toEqual([{ criterion: '1.4.3', level: 'AA' }]);
    expect(parseWcag(['wcag2a', 'wcag1410'])).toEqual([{ criterion: '1.4.10', level: 'A' }]);
    expect(parseWcag(['best-practice', 'cat.aria'])).toEqual([]);
  });

  it('returns an empty list when there are no violations', () => {
    expect(normalizeViolations([])).toEqual([]);
  });

  it('keeps scanner impact separately and stores node evidence', () => {
    const [f] = normalizeViolations([violation()]);
    expect(f.axeImpact).toBe('CRITICAL');
    expect(f.nodeCount).toBe(1);
    expect(f.nodes[0]).toMatchObject({ selector: 'img', tag: 'img', landmark: 'main' });
    expect(f.wcag).toEqual([{ criterion: '1.1.1', level: 'A' }]);
  });

  it('stores several different violations', () => {
    const out = normalizeViolations([violation(), violation({ id: 'button-name', impact: 'serious', nodes: [{ target: ['#b'], html: '<button id="b"></button>' }] })]);
    expect(out.map((f) => f.ruleId)).toEqual(['image-alt', 'button-name']);
  });

  it('removes duplicate findings within a scan', () => {
    expect(normalizeViolations([violation(), violation()])).toHaveLength(1);
    expect(dedupeKey('a', ['x', 'y'])).toBe(dedupeKey('a', ['y', 'x']));
  });

  it('skips malformed entries, tolerates unknown impact, and rejects non-arrays', () => {
    const out = normalizeViolations([null, { id: 5 }, violation({ impact: 'weird' })]);
    expect(out).toHaveLength(1);
    expect(out[0].axeImpact).toBeNull();
    expect(() => normalizeViolations('nope')).toThrow();
  });

  it('redacts form values and caps stored nodes while keeping the true count', () => {
    const nodes = Array.from({ length: 60 }, (_, i) => ({ target: [`#n${i}`], html: '<input value="secret">' }));
    const [f] = normalizeViolations([violation({ nodes })]);
    expect(f.nodeCount).toBe(60);
    expect(f.nodes).toHaveLength(50);
    expect(f.nodes[0].htmlSnippet).not.toContain('secret');
  });

  it('joins shadow DOM / iframe selector paths', () => {
    const [f] = normalizeViolations([violation({ nodes: [{ target: ['iframe', ['#host', 'button']], html: '<button>' }] })]);
    expect(f.nodes[0].selector).toBe('iframe >> #host >> button');
  });
});
