import prisma from '../config/db.js';

// One transaction per scan: either all findings (with nodes and WCAG rows) are saved, or none.
export const saveForScan = (scanId, findings) =>
  prisma.$transaction(
    findings.map(({ nodes, wcag, ...f }) =>
      prisma.finding.create({
        data: { ...f, scanId, nodes: { create: nodes }, wcag: { create: wcag } },
      }),
    ),
  );

// Ownership is enforced through Scan -> Project -> userId; never query findings by id alone.
export const listForOwnedScan = async (userId, scanId) => {
  try {
    return await prisma.finding.findMany({
      where: { scanId, scan: { project: { userId } } },
      include: {
        nodes: { orderBy: { ordinal: 'asc' } },
        wcag: true,
        prediction: true,
        explanation: { include: { feedback: { where: { userId }, select: { rating: true, reason: true, comment: true } } } },
      },
      orderBy: { id: 'asc' },
    });
  } catch (err) {
    return await prisma.finding.findMany({
      where: { scanId, scan: { project: { userId } } },
      include: {
        nodes: { orderBy: { ordinal: 'asc' } },
        wcag: true,
        prediction: true,
        explanation: true,
      },
      orderBy: { id: 'asc' },
    });
  }
};

// Admin view for any scan's findings across the platform.
export const listForScan = async (scanId, feedbackUserId) => {
  try {
    return await prisma.finding.findMany({
      where: { scanId },
      include: {
        nodes: { orderBy: { ordinal: 'asc' } },
        wcag: true,
        prediction: true,
        explanation: { include: { feedback: { where: { userId: feedbackUserId }, select: { rating: true, reason: true, comment: true } } } },
      },
      orderBy: { id: 'asc' },
    });
  } catch (err) {
    return await prisma.finding.findMany({
      where: { scanId },
      include: {
        nodes: { orderBy: { ordinal: 'asc' } },
        wcag: true,
        prediction: true,
        explanation: true,
      },
      orderBy: { id: 'asc' },
    });
  }
};

// Cross-scan monitoring list for Module 3 issue search, filtering, and analytics.
export const listForMonitoring = async ({ userId } = {}) => {
  const where = userId ? { scan: { project: { userId } } } : {};
  return prisma.finding.findMany({
    where,
    include: {
      wcag: true,
      prediction: { select: { priority: true, source: true } },
      explanation: { select: { source: true, explanation: true, suggestedFix: true } },
      nodes: { orderBy: { ordinal: 'asc' }, take: 3, select: { selector: true, tag: true } },
      scan: {
        select: {
          id: true,
          scannedUrl: true,
          createdAt: true,
          status: true,
          projectId: true,
          project: {
            select: {
              id: true,
              name: true,
              user: { select: { email: true } },
            },
          },
        },
      },
    },
    orderBy: [{ scanId: 'desc' }, { id: 'asc' }],
  });
};

// Just rule ids and element counts of one scan; used to compare a scan with the previous one.
export const ruleCountsForScan = (scanId) =>
  prisma.finding.findMany({ where: { scanId }, select: { ruleId: true, nodeCount: true } });
