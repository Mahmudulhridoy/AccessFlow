const STORAGE_KEY = 'accessflow_defects';

export function getDefects(projectId = null) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (!projectId) return list;
    return list.filter((d) => String(d.projectId) === String(projectId));
  } catch {
    return [];
  }
}

export function saveDefect(defect) {
  try {
    const list = getDefects();
    const existingIndex = list.findIndex((d) => d.id === defect.id);
    let updated;
    if (existingIndex >= 0) {
      updated = [...list];
      updated[existingIndex] = { ...updated[existingIndex], ...defect, updatedAt: new Date().toISOString() };
    } else {
      const newDefect = {
        id: defect.id || `DEF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        status: defect.status || 'OPEN',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...defect,
      };
      updated = [newDefect, ...list];
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.error('Failed to save defect', err);
    return [];
  }
}

export function deleteDefect(defectId) {
  try {
    const list = getDefects();
    const updated = list.filter((d) => d.id !== defectId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

export const DEFECT_STATUSES = [
  { id: 'OPEN', label: 'Open', color: 'bg-red-100 text-red-800 border-red-200' },
  { id: 'IN_PROGRESS', label: 'In Progress', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  { id: 'FIXED', label: 'Fixed', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  { id: 'RETEST', label: 'Retest', color: 'bg-purple-100 text-purple-800 border-purple-200' },
  { id: 'CLOSED', label: 'Closed', color: 'bg-green-100 text-green-800 border-green-200' },
];
