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
