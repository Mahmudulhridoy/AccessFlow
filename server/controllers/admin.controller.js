import * as Scan from '../models/scan.model.js';
import * as Finding from '../models/finding.model.js';
import * as MlEvaluation from '../models/mlEvaluation.model.js';
import * as Feedback from '../models/feedback.model.js';
import { summariseFeedback } from '../services/aiFeedback.js';
import { buildAnalytics, buildFacetOptions, filterFindings, primaryCategory } from '../services/monitoring.js';
import { presentEvaluation } from '../services/mlEvaluation.js';
import { ACTIVE_STATUSES, FINISHED_STATUSES } from '../config/scanStatus.js';
import { ERROR_CODES } from '../config/scanErrors.js';

const PAGE_SIZE = 20;
const FINDINGS_PAGE_SIZE = 25;
const ALL_STATUSES = [...ACTIVE_STATUSES, ...FINISHED_STATUSES];

export async function listScans(req, res) {
  const { status, errorCode } = req.query;
  const page = Number(req.query.page ?? 1);

  if (status && !ALL_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Unknown status filter' });
  }
  if (errorCode && !ERROR_CODES.includes(errorCode)) {
    return res.status(400).json({ error: 'Unknown error code filter' });
  }
  if (!Number.isInteger(page) || page < 1) {
    return res.status(400).json({ error: 'Invalid page number' });
  }

  const { total, scans } = await Scan.adminList({ status, errorCode, page, pageSize: PAGE_SIZE });
  res.json({ scans, total, page, pageSize: PAGE_SIZE });
}

export async function summary(req, res) {
  const [byStatus, byErrorCode] = await Promise.all([
    Scan.countByStatus(),
    Scan.countByErrorCode(),
  ]);

  res.json({
    total: byStatus.reduce((sum, row) => sum + row._count._all, 0),
    byStatus: byStatus.map((row) => ({ status: row.status, count: row._count._all })),
    byErrorCode: byErrorCode.map((row) => ({ errorCode: row.errorCode, count: row._count._all })),
  });
}

// Platform-level issue search & filtering for Admin Dashboard (M3-FR1 & M3-FR2).
export async function listFindings(req, res) {
  const page = Number(req.query.page ?? 1);
  if (!Number.isInteger(page) || page < 1) {
    return res.status(400).json({ error: 'Invalid page number' });
  }

  const all = await Finding.listForMonitoring();
  const filtered = filterFindings(all, req.query);
  const start = (page - 1) * FINDINGS_PAGE_SIZE;
  const pageItems = filtered.slice(start, start + FINDINGS_PAGE_SIZE).map((f) => ({
    id: f.id,
    scanId: f.scanId,
    ruleId: f.ruleId,
    axeImpact: f.axeImpact,
    description: f.description,
    help: f.help,
    nodeCount: f.nodeCount,
    category: primaryCategory(f.tags),
    wcag: f.wcag,
    priority: f.prediction?.priority || 'NONE',
    prioritySource: f.prediction?.source || 'NONE',
    explanationSource: f.explanation?.source || null,
    sampleSelector: f.nodes?.[0]?.selector || null,
    scan: f.scan,
  }));

  res.json({
    total: filtered.length,
    page,
    pageSize: FINDINGS_PAGE_SIZE,
    findings: pageItems,
    facets: buildFacetOptions(all),
  });
}

// Platform-wide issue statistics, priority distribution, WCAG distribution, and scan trends (M3-FR3).
export async function analytics(req, res) {
  const [findingsList, scansList] = await Promise.all([
    Finding.listForMonitoring(),
    Scan.listForAnalytics(),
  ]);
  res.json(buildAnalytics(findingsList, scansList));
}

// Read-only: lists saved evaluation records exactly as imported from the training pipeline.
export async function mlEvaluations(req, res) {
  const rows = await MlEvaluation.list();
  res.json({ evaluations: rows.map(presentEvaluation) });
}

// Read-only summary of what users thought of the AI explanations. Ratings are opinions, not ground truth.
export async function aiFeedback(req, res) {
  res.json({ summary: summariseFeedback(await Feedback.listForAdmin()) });
}
