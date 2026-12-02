import * as Scan from '../models/scan.model.js';
import * as Project from '../models/project.model.js';
import * as Finding from '../models/finding.model.js';
import * as Feedback from '../models/feedback.model.js';
import { compareScans } from '../services/aiFeedback.js';
import { buildAnalytics, buildFacetOptions, filterFindings, primaryCategory } from '../services/monitoring.js';
import { AI_DISCLAIMER } from '../services/llmExplanationService.js';
import { enqueueScan } from '../services/scanWorker.js';

const DAILY_LIMIT = 20;
const DAY = 24 * 60 * 60 * 1000;
const FINDINGS_PAGE_SIZE = 25;

const parseId = (value) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
};

export async function get(req, res) {
  const id = parseId(req.params.id);
  const isAdmin = req.user?.role === 'ADMIN';
  const scan = id ? (isAdmin ? await Scan.findById(id) : await Scan.findOwned(req.user.id, id)) : null;
  if (!scan) return res.status(404).json({ error: 'Scan not found' });
  res.json({ scan });
}

export async function listForProject(req, res) {
  const id = parseId(req.params.id);
  const project = id ? await Project.findOwned(req.user.id, id) : null;
  if (!project) return res.status(404).json({ error: 'Project not found' });

  const rows = await Scan.listByProject(project.id);
  const scans = rows.map(({ _count, ...scan }) => ({ ...scan, findingCount: _count?.findings ?? null }));
  res.json({ scans });
}

export async function start(req, res) {
  const id = parseId(req.params.id) ?? parseId(req.body?.projectId);
  const project = id ? await Project.findOwned(req.user.id, id) : null;
  if (!project) return res.status(404).json({ error: 'Project not found' });

  if (req.body?.permissionConfirmed !== true) {
    return res.status(400).json({ error: 'Confirm that you are allowed to test this website' });
  }

  if (await Project.hasActiveScan(project.id)) {
    return res.status(409).json({ error: 'A scan is already running for this project' });
  }

  const recent = await Scan.countSince(req.user.id, new Date(Date.now() - DAY));
  if (recent >= DAILY_LIMIT) {
    return res.status(429).json({ error: 'Daily scan limit reached. Try again tomorrow.' });
  }

  const scan = await Scan.create(project.id, project.url);
  enqueueScan(scan.id);
  res.status(202).json({ scan });
}

const count = (items, pick) =>
  items.reduce((acc, item) => {
    const key = pick(item) ?? 'NONE';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

const publicFinding = ({ prediction, explanation, ...f }) => ({
  ...f,
  explanation: explanation
    ? (({ feedback, ...rest }) => ({ ...rest, myFeedback: feedback?.[0] ?? null }))(explanation)
    : null,
  prediction: prediction
    ? {
        priority: prediction.priority,
        source: prediction.source,
        modelName: prediction.modelName,
        modelVersion: prediction.modelVersion,
        probabilities: prediction.probabilities,
      }
    : null,
});

export async function findings(req, res) {
  const id = parseId(req.params.id);
  const isAdmin = req.user?.role === 'ADMIN';
  const scan = id ? (isAdmin ? await Scan.findById(id) : await Scan.findOwned(req.user.id, id)) : null;
  if (!scan) return res.status(404).json({ error: 'Scan not found' });

  const items = isAdmin
    ? await Finding.listForScan(scan.id, req.user.id)
    : await Finding.listForOwnedScan(req.user.id, scan.id);

  // Support explicit comparison against any completed scan of the same project
  let prev = null;
  const compareToId = parseId(req.query?.compareTo);
  if (compareToId && compareToId !== scan.id) {
    const candidate = isAdmin ? await Scan.findById(compareToId) : await Scan.findOwned(req.user.id, compareToId);
    if (candidate && candidate.projectId === scan.projectId) {
      prev = candidate;
    }
  } else {
    prev = await Scan.previousCompleted(scan);
  }

  const [{ comparison, changes }, comparableScans] = await Promise.all([
    Promise.resolve(compareScans(items, prev ? await Finding.ruleCountsForScan(prev.id) : [], prev?.id ?? null)),
    Scan.listCompletedByProject(scan.projectId),
  ]);

  res.json({
    comparison,
    comparableScans: comparableScans.filter((s) => s.id !== scan.id),
    scan: { id: scan.id, status: scan.status, axeVersion: scan.axeVersion ?? null, rulesetId: scan.rulesetId ?? null },
    summary: {
      total: items.length,
      byPriority: count(items, (f) => f.prediction?.priority),
      byScannerImpact: count(items, (f) => f.axeImpact),
      prioritySources: count(items, (f) => f.prediction?.source),
    },
    findings: items.map((f) => ({ ...publicFinding(f), change: changes[f.ruleId] ?? null })),
    aiDisclaimer: AI_DISCLAIMER,
    disclaimer: 'Automated checks cover a selected rule set only and do not prove a page is accessible.',
  });
}

// Cross-scan issue search & filtering for the authenticated user (M3-FR1).
export async function listAllFindings(req, res) {
  const page = Number(req.query.page ?? 1);
  if (!Number.isInteger(page) || page < 1) {
    return res.status(400).json({ error: 'Invalid page number' });
  }

  const all = await Finding.listForMonitoring({ userId: req.user.id });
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

// Aggregated user dashboard analytics: issue stats, priority/WCAG distributions, scan trends (M3-FR3).
export async function dashboardAnalytics(req, res) {
  const [findingsList, scansList] = await Promise.all([
    Finding.listForMonitoring({ userId: req.user.id }),
    Scan.listForAnalytics({ userId: req.user.id }),
  ]);
  res.json(buildAnalytics(findingsList, scansList));
}

// A user rates one AI explanation (helpful / not helpful, with an optional reason and comment).
export async function feedback(req, res) {
  const findingId = parseId(req.params.id);
  const isAdmin = req.user?.role === 'ADMIN';
  const explanation = findingId ? await Feedback.findOwnedExplanation(req.user.id, findingId, isAdmin) : null;
  if (!explanation) return res.status(404).json({ error: 'Explanation not found' });

  const saved = await Feedback.upsert(explanation.id, req.user.id, req.body);
  res.json({ feedback: saved });
}
