import { useState, useEffect } from 'react';
import { getDefects, saveDefect, deleteDefect, DEFECT_STATUSES } from '../utils/defects';
import { PRIORITY_LABELS, IMPACT_LABELS } from '../utils/findings';
import { downloadTextFile } from '../utils/clipboard';
import AppLayout from './AppLayout';
import QAToolkitModal from './QAToolkitModal';

export default function DefectTracker({ projectId = null, standalone = true, targetUrl = null }) {
  const [defects, setDefects] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [editingDefect, setEditingDefect] = useState(null);
  const [isNew, setIsNew] = useState(false);
  const [qaToolkitDefect, setQaToolkitDefect] = useState(null);

  useEffect(() => {
    setDefects(getDefects(projectId));
  }, [projectId]);

  const reload = () => setDefects(getDefects(projectId));

  const handleStatusChange = (defect, newStatus) => {
    saveDefect({ ...defect, status: newStatus });
    reload();
  };

  const handleDelete = (id) => {
    if (window.confirm('Delete this defect?')) {
      deleteDefect(id);
      reload();
    }
  };

  const handleSaveModal = (e) => {
    e.preventDefault();
    const form = e.target;
    saveDefect({
      ...editingDefect,
      ruleId: form.ruleId.value,
      description: form.description.value,
      priority: form.priority.value,
      severity: form.severity.value,
      status: form.status.value,
      expectedResult: form.expectedResult.value,
      actualResult: form.actualResult.value,
      notes: form.notes.value,
      selector: form.selector.value,
      projectId: projectId || editingDefect?.projectId || null,
    });
    setEditingDefect(null);
    setIsNew(false);
    reload();
  };

  const exportCSV = () => {
    if (defects.length === 0) return;
    const headers = ['ID', 'Rule', 'Priority', 'Severity', 'Status', 'Selector', 'Expected', 'Actual', 'Notes', 'Created'];
    const rows = defects.map((d) => [
      d.id,
      `"${(d.ruleId || '').replace(/"/g, '""')}"`,
      d.priority || '',
      d.severity || '',
      d.status || '',
      `"${(d.selector || '').replace(/"/g, '""')}"`,
      `"${(d.expectedResult || '').replace(/"/g, '""')}"`,
      `"${(d.actualResult || '').replace(/"/g, '""')}"`,
      `"${(d.notes || '').replace(/"/g, '""')}"`,
      d.createdAt || '',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    downloadTextFile(`accessflow_defects_${Date.now()}.csv`, csv, 'text/csv;charset=utf-8');
  };

  const counts = DEFECT_STATUSES.reduce((acc, s) => {
    acc[s.id] = defects.filter((d) => d.status === s.id).length;
    return acc;
  }, {});

  const filtered = defects.filter((d) => {
    if (statusFilter !== 'ALL' && d.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (d.ruleId && d.ruleId.toLowerCase().includes(q)) ||
      (d.description && d.description.toLowerCase().includes(q)) ||
      (d.selector && d.selector.toLowerCase().includes(q)) ||
      (d.notes && d.notes.toLowerCase().includes(q))
    );
  });

  /* ─── resolve scan URL for QA toolkit ─── */
  const resolvedUrl = targetUrl || null;

  const content = (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          {standalone ? (
            <h1 className="text-[22px] font-bold text-ink">SQA Defect Hub</h1>
          ) : (
            <h2 className="text-xl font-bold text-ink">SQA Defect Hub</h2>
          )}
          <p className="text-xs text-muted">Open → In Progress → Fixed → Retest → Closed</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCSV}
            disabled={defects.length === 0}
            className="rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-bold text-ink shadow-xs hover:bg-page transition-all disabled:opacity-50"
          >
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setIsNew(true);
              setEditingDefect({
                id: `DEF-${Date.now()}`,
                ruleId: '',
                description: '',
                priority: 'MEDIUM',
                severity: 'MODERATE',
                status: 'OPEN',
                expectedResult: '',
                actualResult: '',
                notes: '',
                selector: '',
              });
            }}
            className="rounded-full bg-brand px-4 py-2 text-xs font-bold text-[var(--color-btn-fg)] shadow-xs hover:bg-forest-mid transition-all"
          >
            + New Defect
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <button
          type="button"
          onClick={() => setStatusFilter('ALL')}
          className={`cursor-pointer rounded-2xl border p-3.5 text-left transition-all ${
            statusFilter === 'ALL' ? 'border-brand bg-brand/5 shadow-xs' : 'border-line bg-white hover:bg-page'
          }`}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Total</p>
          <p className="mt-1 text-2xl font-bold text-ink">{defects.length}</p>
        </button>
        {DEFECT_STATUSES.map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => setStatusFilter(st.id)}
            className={`cursor-pointer rounded-2xl border p-3.5 text-left transition-all ${
              statusFilter === st.id ? 'border-brand bg-brand/5 shadow-xs' : 'border-line bg-white hover:bg-page'
            }`}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{st.label}</p>
            <p className="mt-1 text-2xl font-bold text-ink">{counts[st.id] || 0}</p>
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter('ALL')}
            className={`rounded-full px-3 py-1 text-xs font-semibold border ${
              statusFilter === 'ALL' ? 'bg-brand text-[var(--color-btn-fg)] border-brand' : 'bg-white text-ink border-line hover:bg-page'
            }`}
          >
            All ({defects.length})
          </button>
          {DEFECT_STATUSES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStatusFilter(s.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold border ${
                statusFilter === s.id ? 'bg-brand text-[var(--color-btn-fg)] border-brand' : 'bg-white text-ink border-line hover:bg-page'
              }`}
            >
              {s.label} ({counts[s.id] || 0})
            </button>
          ))}
        </div>
        <div className="ml-auto w-full sm:w-auto">
          <input
            type="search"
            aria-label="Search defects"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search rule, selector…"
            className="h-9 w-full min-w-[220px] rounded-full border border-line bg-white px-4 text-xs focus:border-brand focus:outline-none"
          />
        </div>
      </div>

      {/* Defect Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-muted">
          <p className="font-semibold text-ink">No defects recorded</p>
          <p className="mt-1 text-xs">Create a defect from a finding or click + New Defect.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((d) => {
            const statusObj = DEFECT_STATUSES.find((s) => s.id === d.status) || DEFECT_STATUSES[0];
            return (
              <div key={d.id} className="rounded-2xl border border-line bg-white p-4 shadow-xs hover:shadow-sm transition-shadow">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    {/* Badge row */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-muted">{d.id}</span>
                      <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusObj.color}`}>
                        {statusObj.label}
                      </span>
                      {d.priority && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                          {PRIORITY_LABELS[d.priority] || d.priority}
                        </span>
                      )}
                      {d.severity && (
                        <span className="rounded-full border border-line px-2 py-0.5 text-[11px] font-semibold text-muted">
                          {IMPACT_LABELS[d.severity] || d.severity}
                        </span>
                      )}
                      <code className="text-xs text-brand font-semibold">{d.ruleId}</code>
                    </div>

                    <h4 className="mt-2 text-sm font-bold text-ink">{d.description || d.ruleId}</h4>

                    {d.selector && (
                      <div className="mt-1.5">
                        <code className="break-all text-xs font-mono text-slate-700 bg-slate-50 px-1.5 py-0.5 rounded">
                          {d.selector}
                        </code>
                      </div>
                    )}

                    {/* Expected / Actual inline */}
                    {(d.expectedResult || d.actualResult) && (
                      <div className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2 text-xs">
                        {d.expectedResult && (
                          <p className="text-slate-600">
                            <span className="font-bold text-slate-800">Expected: </span>{d.expectedResult}
                          </p>
                        )}
                        {d.actualResult && (
                          <p className="text-slate-600">
                            <span className="font-bold text-slate-800">Actual: </span>{d.actualResult}
                          </p>
                        )}
                      </div>
                    )}

                    {d.notes && (
                      <div className="mt-2 rounded-lg bg-amber-50 border border-amber-100 px-2.5 py-1.5 text-xs text-slate-700">
                        <span className="font-semibold text-slate-900">Notes: </span>{d.notes}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-1.5 sm:self-start">
                    <select
                      aria-label={`Status for ${d.description || d.ruleId}`}
                      value={d.status}
                      onChange={(e) => handleStatusChange(d, e.target.value)}
                      className="rounded-lg border border-line bg-page px-2 py-1 text-xs font-semibold text-ink"
                    >
                      {DEFECT_STATUSES.map((s) => (
                        <option key={s.id} value={s.id}>{s.label}</option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => setQaToolkitDefect(d)}
                      title="Export to QA Tools (Jira, Selenium, Playwright)"
                      className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
                    >
                      QA Export
                    </button>

                    <button
                      type="button"
                      onClick={() => { setIsNew(false); setEditingDefect(d); }}
                      className="rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-ink hover:bg-page"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(d.id)}
                      className="rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--color-danger-soft-fg)] hover:brightness-95"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit / New Defect Modal */}
      {editingDefect && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingDefect(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="defect-modal-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-xl"
          >
            <h3 id="defect-modal-title" className="text-lg font-bold text-ink">{isNew ? 'New Defect' : 'Edit Defect'}</h3>
            <form onSubmit={handleSaveModal} className="mt-4 space-y-3">
              <div>
                <label htmlFor="defect-ruleId" className="block text-xs font-bold uppercase text-muted">Rule ID</label>
                <input
                  id="defect-ruleId"
                  name="ruleId"
                  defaultValue={editingDefect.ruleId}
                  required
                  className="mt-1 w-full rounded-xl border border-line p-2 text-xs"
                />
              </div>

              <div>
                <label htmlFor="defect-description" className="block text-xs font-bold uppercase text-muted">Description</label>
                <textarea
                  id="defect-description"
                  name="description"
                  defaultValue={editingDefect.description}
                  rows={2}
                  className="mt-1 w-full rounded-xl border border-line p-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="defect-priority" className="block text-xs font-bold uppercase text-muted">Priority</label>
                  <select id="defect-priority" name="priority" defaultValue={editingDefect.priority || 'MEDIUM'} className="mt-1 w-full rounded-xl border border-line p-2 text-xs">
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="defect-severity" className="block text-xs font-bold uppercase text-muted">Severity</label>
                  <select id="defect-severity" name="severity" defaultValue={editingDefect.severity || 'MODERATE'} className="mt-1 w-full rounded-xl border border-line p-2 text-xs">
                    <option value="CRITICAL">Critical</option>
                    <option value="SERIOUS">Serious</option>
                    <option value="MODERATE">Moderate</option>
                    <option value="MINOR">Minor</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="defect-status" className="block text-xs font-bold uppercase text-muted">Status</label>
                <select id="defect-status" name="status" defaultValue={editingDefect.status || 'OPEN'} className="mt-1 w-full rounded-xl border border-line p-2 text-xs">
                  {DEFECT_STATUSES.map((s) => (
                    <option key={s.id} value={s.id}>{s.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="defect-selector" className="block text-xs font-bold uppercase text-muted">CSS Selector</label>
                <input
                  id="defect-selector"
                  name="selector"
                  defaultValue={editingDefect.selector}
                  className="mt-1 w-full rounded-xl border border-line p-2 text-xs font-mono"
                />
              </div>

              <div>
                <label htmlFor="defect-expected" className="block text-xs font-bold uppercase text-muted">Expected Result</label>
                <input
                  id="defect-expected"
                  name="expectedResult"
                  defaultValue={editingDefect.expectedResult}
                  className="mt-1 w-full rounded-xl border border-line p-2 text-xs"
                />
              </div>

              <div>
                <label htmlFor="defect-actual" className="block text-xs font-bold uppercase text-muted">Actual Result</label>
                <input
                  id="defect-actual"
                  name="actualResult"
                  defaultValue={editingDefect.actualResult}
                  className="mt-1 w-full rounded-xl border border-line p-2 text-xs"
                />
              </div>

              <div>
                <label htmlFor="defect-notes" className="block text-xs font-bold uppercase text-muted">Notes</label>
                <textarea
                  id="defect-notes"
                  name="notes"
                  defaultValue={editingDefect.notes}
                  rows={2}
                  className="mt-1 w-full rounded-xl border border-line p-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingDefect(null)}
                  className="rounded-xl border border-line px-4 py-2 text-xs font-bold hover:bg-page"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-brand px-5 py-2 text-xs font-bold text-[var(--color-btn-fg)] hover:bg-forest-mid"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QA Toolkit Export Modal */}
      {qaToolkitDefect && (
        <QAToolkitModal
          defect={qaToolkitDefect}
          targetUrl={resolvedUrl}
          onClose={() => setQaToolkitDefect(null)}
        />
      )}
    </div>
  );

  if (!standalone) return content;

  return (
    <AppLayout title="SQA Defect Hub">
      {content}
    </AppLayout>
  );
}
