import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { IMPACT_LABELS, PRIORITY_LABELS, priorityBadge } from '../utils/findings';
import { alertBox, card, input, label } from '../utils/ui';
import AppLayout from './AppLayout';

export function IssueExplorerPanel({ endpoint = '/findings', isAdmin = false, title = 'Issue Explorer' }) {
  const [filters, setFilters] = useState({ q: '', priority: '', wcag: '', ruleId: '', scanId: '', category: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .get(endpoint, {
        params: {
          q: filters.q.trim() || undefined,
          priority: filters.priority || undefined,
          wcag: filters.wcag || undefined,
          ruleId: filters.ruleId || undefined,
          scanId: filters.scanId || undefined,
          category: filters.category || undefined,
          page,
        },
      })
      .then((res) => {
        if (!cancelled) {
          setData(res.data);
          setError('');
        }
      })
      .catch(() => {
        if (!cancelled) setError('Could not load issues');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [endpoint, filters, page]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const resetAll = () => {
    setFilters({ q: '', priority: '', wcag: '', ruleId: '', scanId: '', category: '' });
    setPage(1);
  };

  const facets = data?.facets || { rules: [], criteria: [], categories: [], scans: [] };
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <section className={card}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-ink">{title}</h2>
          <p className="text-xs text-muted">
            Search and filter issues by priority, WCAG criterion, rule type, scan, and category.
          </p>
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={resetAll}
            className="rounded-full border border-line bg-page px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-cream-deep"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Filter Controls */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div>
          <label htmlFor="issue-search" className={label}>Search</label>
          <input
            id="issue-search"
            type="search"
            placeholder="Rule, selector, URL…"
            value={filters.q}
            onChange={(e) => updateFilter('q', e.target.value)}
            className={input}
          />
        </div>

        <div>
          <label htmlFor="issue-priority" className={label}>Priority</label>
          <select
            id="issue-priority"
            value={filters.priority}
            onChange={(e) => updateFilter('priority', e.target.value)}
            className={input}
          >
            <option value="">All priorities</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
            <option value="NONE">Not prioritised</option>
          </select>
        </div>

        <div>
          <label htmlFor="issue-wcag" className={label}>WCAG criterion</label>
          <select
            id="issue-wcag"
            value={filters.wcag}
            onChange={(e) => updateFilter('wcag', e.target.value)}
            className={input}
          >
            <option value="">All criteria</option>
            {facets.criteria.map((c) => (
              <option key={c} value={c}>WCAG {c}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="issue-rule" className={label}>Rule type</label>
          <select
            id="issue-rule"
            value={filters.ruleId}
            onChange={(e) => updateFilter('ruleId', e.target.value)}
            className={input}
          >
            <option value="">All rules</option>
            {facets.rules.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="issue-scan" className={label}>Scan</label>
          <select
            id="issue-scan"
            value={filters.scanId}
            onChange={(e) => updateFilter('scanId', e.target.value)}
            className={input}
          >
            <option value="">All scans</option>
            {facets.scans.map((s) => (
              <option key={s.id} value={s.id}>
                #{s.id} · {s.projectName || s.scannedUrl}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="issue-category" className={label}>Issue category</label>
          <select
            id="issue-category"
            value={filters.category}
            onChange={(e) => updateFilter('category', e.target.value)}
            className={input}
          >
            <option value="">All categories</option>
            {facets.categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <p role="alert" className={`${alertBox} mt-4`}>{error}</p>}

      {loading && !data ? (
        <p className="mt-4 text-sm text-muted">Loading issues...</p>
      ) : data?.findings?.length === 0 ? (
        <p className="mt-5 rounded-xl border border-dashed border-line bg-page p-6 text-center text-sm text-muted">
          No issues match your current filters.
        </p>
      ) : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-line bg-page text-muted">
                <th scope="col" className="p-3 font-semibold">Issue / Rule</th>
                <th scope="col" className="p-3 font-semibold">Priority</th>
                <th scope="col" className="p-3 font-semibold">WCAG</th>
                <th scope="col" className="p-3 font-semibold">Category</th>
                <th scope="col" className="p-3 font-semibold">Scan</th>
                {isAdmin && <th scope="col" className="p-3 font-semibold">Owner</th>}
                <th scope="col" className="p-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {(data?.findings || []).map((f) => (
                <tr key={f.id} className="border-b border-line">
                  <td className="max-w-xs p-3">
                    <p className="font-semibold text-ink">{f.help || f.description}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-muted">
                      {f.ruleId} · {f.nodeCount} element{f.nodeCount === 1 ? '' : 's'} ({IMPACT_LABELS[f.axeImpact] || f.axeImpact || 'Unknown'})
                    </p>
                  </td>
                  <td className="p-3">
                    <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${priorityBadge(f.priority === 'NONE' ? null : f.priority)}`}>
                      {PRIORITY_LABELS[f.priority] || 'Not prioritised'}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-1">
                      {(f.wcag || []).length === 0 ? (
                        <span className="text-xs text-muted">—</span>
                      ) : (
                        f.wcag.map((w) => (
                          <span key={w.criterion} className="rounded-full border border-line bg-page px-2 py-0.5 text-[11px] font-semibold text-ink">
                            {w.criterion}
                          </span>
                        ))
                      )}
                    </div>
                  </td>
                  <td className="p-3 capitalize text-muted">{f.category}</td>
                  <td className="p-3">
                    <span className="font-semibold text-ink">#{f.scanId}</span>{' '}
                    <span className="text-xs text-muted">{f.scan?.project?.name}</span>
                  </td>
                  {isAdmin && <td className="p-3 text-xs text-muted">{f.scan?.project?.user?.email || '—'}</td>}
                  <td className="p-3">
                    <Link
                      to={`/scans/${f.scanId}`}
                      className="inline-flex min-h-9 items-center rounded-full border border-line bg-page px-3 text-xs font-semibold text-ink hover:bg-cream-deep"
                    >
                      View Scan
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && data.total > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[13px]">
          <span className="text-xs text-muted">
            Showing {data.findings.length} of {data.total} matching issues
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPage((p) => p - 1)}
              disabled={page <= 1}
              className="min-h-10 rounded-full border border-line px-4 text-xs font-semibold disabled:opacity-50"
            >
              Previous
            </button>
            <span className="text-xs text-muted">Page {page} of {totalPages}</span>
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= totalPages}
              className="min-h-10 rounded-full border border-line px-4 text-xs font-semibold disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export default function IssueExplorerPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  return (
    <AppLayout title={isAdmin ? 'Platform Issues' : 'Issue Explorer'}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-ink">
            {isAdmin ? 'Platform-wide Accessibility Issues' : 'All Issues Across Your Scans'}
          </h1>
          <p className="mt-0.5 text-xs text-muted">
            Search and filter issues by priority, WCAG criterion, rule type, scan, and category.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to={isAdmin ? '/admin/analytics' : '/analytics'}
            className="rounded-full border border-line bg-ivory px-4 py-2 text-xs font-bold text-ink hover:bg-cream-deep"
          >
            {isAdmin ? 'Platform Analytics' : 'Analytics'}
          </Link>
          <Link
            to={isAdmin ? '/admin/scans' : '/dashboard'}
            className="rounded-full bg-forest px-4 py-2 text-xs font-bold text-[var(--color-btn-fg)] hover:bg-forest-mid"
          >
            {isAdmin ? 'All Scans' : 'My Projects'}
          </Link>
        </div>
      </div>

      <IssueExplorerPanel
        endpoint={isAdmin ? '/admin/findings' : '/findings'}
        isAdmin={isAdmin}
        title="Filter & Search Findings"
      />
    </AppLayout>
  );
}
