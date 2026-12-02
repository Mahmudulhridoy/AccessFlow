export function extractCategories(tags) {
  if (!Array.isArray(tags)) return [];
  return tags
    .filter((t) => typeof t === 'string' && t.startsWith('cat.'))
    .map((t) => t.slice(4))
    .filter(Boolean);
}

export function primaryCategory(tags) {
  return extractCategories(tags)[0] || 'general';
}

export function filterFindings(items, filters = {}) {
  const q = (filters.q || '').trim().toLowerCase();
  const priority = (filters.priority || '').trim().toUpperCase();
  const wcag = (filters.wcag || '').trim();
  const ruleId = (filters.ruleId || '').trim();
  const scanId = filters.scanId ? Number(filters.scanId) : null;
  const category = (filters.category || '').trim().toLowerCase();

  return items.filter((f) => {
    if (priority) {
      const p = f.prediction?.priority || 'NONE';
      if (p !== priority) return false;
    }
    if (wcag) {
      const hasCrit = (f.wcag || []).some((w) => w.criterion === wcag);
      if (!hasCrit) return false;
    }
    if (ruleId && f.ruleId !== ruleId) return false;
    if (scanId && f.scanId !== scanId) return false;
    if (category) {
      const cats = extractCategories(f.tags);
      const effective = cats.length > 0 ? cats : ['general'];
      if (!effective.includes(category)) return false;
    }
    if (q) {
      const hay = [
        f.ruleId,
        f.description,
        f.help,
        f.scan?.scannedUrl,
        f.scan?.project?.name,
        ...(f.nodes || []).map((n) => n.selector),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function buildFacetOptions(items) {
  const rules = new Set();
  const criteria = new Set();
  const categories = new Set();
  const scansMap = new Map();

  for (const f of items) {
    if (f.ruleId) rules.add(f.ruleId);
    for (const w of f.wcag || []) {
      if (w.criterion) criteria.add(w.criterion);
    }
    const cats = extractCategories(f.tags);
    if (cats.length > 0) cats.forEach((c) => categories.add(c));
    else categories.add('general');

    if (f.scan && !scansMap.has(f.scan.id)) {
      scansMap.set(f.scan.id, {
        id: f.scan.id,
        scannedUrl: f.scan.scannedUrl,
        projectName: f.scan.project?.name || '',
        createdAt: f.scan.createdAt,
      });
    }
  }

  return {
    rules: [...rules].sort(),
    criteria: [...criteria].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    categories: [...categories].sort(),
    scans: [...scansMap.values()].sort((a, b) => b.id - a.id),
  };
}

export function buildAnalytics(findings, scans) {
  const priorityCounts = { HIGH: 0, MEDIUM: 0, LOW: 0, NONE: 0 };
  const criterionMap = new Map();
  const categoryMap = new Map();
  const uniqueRules = new Set();
  let affectedElements = 0;

  for (const f of findings) {
    const p = f.prediction?.priority || 'NONE';
    priorityCounts[p] = (priorityCounts[p] || 0) + 1;
    uniqueRules.add(f.ruleId);
    affectedElements += f.nodeCount || 0;

    for (const w of f.wcag || []) {
      const existing = criterionMap.get(w.criterion) || { criterion: w.criterion, level: w.level || '', count: 0 };
      existing.count += 1;
      criterionMap.set(w.criterion, existing);
    }

    const cat = primaryCategory(f.tags);
    categoryMap.set(cat, (categoryMap.get(cat) || 0) + 1);
  }

  // Group High-priority counts per scan for trend visualization
  const highByScan = new Map();
  for (const f of findings) {
    if (f.prediction?.priority === 'HIGH') {
      highByScan.set(f.scanId, (highByScan.get(f.scanId) || 0) + 1);
    }
  }

  const orderedScans = [...scans]
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .slice(-14);

  const scanTrends = orderedScans.map((s) => {
    const issues = s._count?.findings ?? 0;
    return {
      id: s.id,
      label: `#${s.id} · ${new Date(s.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`,
      createdAt: s.createdAt,
      projectName: s.project?.name || '',
      url: s.scannedUrl,
      issues,
      highPriority: highByScan.get(s.id) || 0,
      score: Math.max(12, Math.min(100, 100 - issues * 6)),
    };
  });

  return {
    issueStats: {
      totalIssues: findings.length,
      affectedElements,
      highPriority: priorityCounts.HIGH,
      mediumPriority: priorityCounts.MEDIUM,
      lowPriority: priorityCounts.LOW,
      unprioritized: priorityCounts.NONE,
      uniqueRules: uniqueRules.size,
      completedScans: scans.length,
    },
    priorityDistribution: [
      { priority: 'HIGH', label: 'High', count: priorityCounts.HIGH },
      { priority: 'MEDIUM', label: 'Medium', count: priorityCounts.MEDIUM },
      { priority: 'LOW', label: 'Low', count: priorityCounts.LOW },
      { priority: 'NONE', label: 'Unprioritised', count: priorityCounts.NONE },
    ],
    wcagDistribution: [...criterionMap.values()]
      .sort((a, b) => b.count - a.count || a.criterion.localeCompare(b.criterion, undefined, { numeric: true }))
      .slice(0, 10),
    categoryDistribution: [...categoryMap.entries()]
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count),
    scanTrends,
  };
}
