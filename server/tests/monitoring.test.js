import { describe, it, expect } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import { buildAnalytics, buildFacetOptions, filterFindings } from '../services/monitoring.js';

const token = (id, role = 'USER') => jwt.sign({ sub: id, role }, process.env.JWT_ACCESS_SECRET || 'test-secret', { expiresIn: '5m' });

const sampleFindings = [
  {
    id: 1,
    scanId: 10,
    ruleId: 'color-contrast',
    description: 'Elements must meet minimum color contrast ratio thresholds',
    help: 'Ensure contrast is at least 4.5:1',
    nodeCount: 4,
    tags: ['wcag2aa', 'wcag143', 'cat.color'],
    wcag: [{ criterion: '1.4.3', level: 'AA' }],
    prediction: { priority: 'HIGH', source: 'ML' },
    nodes: [{ selector: 'button.submit' }],
    scan: { id: 10, scannedUrl: 'https://example.com', createdAt: '2026-12-01T10:00:00Z', project: { id: 1, name: 'Marketing' } },
  },
  {
    id: 2,
    scanId: 11,
    ruleId: 'label',
    description: 'Form elements must have labels',
    help: 'Add a label to every input',
    nodeCount: 2,
    tags: ['wcag2a', 'wcag412', 'cat.forms'],
    wcag: [{ criterion: '4.1.2', level: 'A' }],
    prediction: { priority: 'MEDIUM', source: 'FALLBACK_AXE_IMPACT' },
    nodes: [{ selector: 'input#email' }],
    scan: { id: 11, scannedUrl: 'https://example.com/contact', createdAt: '2026-12-02T10:00:00Z', project: { id: 1, name: 'Marketing' } },
  },
];

describe('Module 3 monitoring service', () => {
  it('filters findings by priority, WCAG criterion, ruleId, scanId, category, and search query', () => {
    expect(filterFindings(sampleFindings, { priority: 'HIGH' })).toHaveLength(1);
    expect(filterFindings(sampleFindings, { wcag: '4.1.2' })[0].id).toBe(2);
    expect(filterFindings(sampleFindings, { ruleId: 'color-contrast' })[0].id).toBe(1);
    expect(filterFindings(sampleFindings, { scanId: '11' })[0].id).toBe(2);
    expect(filterFindings(sampleFindings, { category: 'forms' })[0].id).toBe(2);
    expect(filterFindings(sampleFindings, { q: 'input#email' })[0].id).toBe(2);
    expect(filterFindings(sampleFindings, { q: 'contrast' })[0].id).toBe(1);
  });

  it('builds sorted facet options and dashboard analytics', () => {
    const facets = buildFacetOptions(sampleFindings);
    expect(facets.rules).toEqual(['color-contrast', 'label']);
    expect(facets.criteria).toEqual(['1.4.3', '4.1.2']);
    expect(facets.categories).toEqual(['color', 'forms']);
    expect(facets.scans.map((s) => s.id)).toEqual([11, 10]);

    const stats = buildAnalytics(sampleFindings, [
      { id: 10, scannedUrl: 'https://example.com', createdAt: '2026-12-01T10:00:00Z', project: { name: 'Marketing' }, _count: { findings: 1 } },
      { id: 11, scannedUrl: 'https://example.com/contact', createdAt: '2026-12-02T10:00:00Z', project: { name: 'Marketing' }, _count: { findings: 1 } },
    ]);
    expect(stats.issueStats).toMatchObject({ totalIssues: 2, affectedElements: 6, highPriority: 1, mediumPriority: 1, uniqueRules: 2, completedScans: 2 });
    expect(stats.wcagDistribution[0].criterion).toBe('1.4.3');
    expect(stats.scanTrends).toHaveLength(2);
  });
});

describe('Module 3 API auth guards', () => {
  it('enforces auth on user findings/analytics and ADMIN role on admin findings/analytics', async () => {
    expect((await request(app).get('/api/findings')).status).toBe(401);
    expect((await request(app).get('/api/dashboard/analytics')).status).toBe(401);
    expect((await request(app).get('/api/admin/findings')).status).toBe(401);
    expect((await request(app).get('/api/admin/analytics')).status).toBe(401);

    const userToken = token(1, 'USER');
    expect((await request(app).get('/api/admin/findings').set('Authorization', `Bearer ${userToken}`)).status).toBe(403);
    expect((await request(app).get('/api/admin/analytics').set('Authorization', `Bearer ${userToken}`)).status).toBe(403);
  });
});
