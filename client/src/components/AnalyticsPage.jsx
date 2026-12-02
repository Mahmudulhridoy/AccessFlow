import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { alertBox, card } from '../utils/ui';
import AppLayout from './AppLayout';
import AnalyticsOverview from './AnalyticsOverview';

export default function AnalyticsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get(isAdmin ? '/admin/analytics' : '/dashboard/analytics')
      .then((res) => {
        setData(res.data);
        setError('');
      })
      .catch(() => setError('Could not load analytics'))
      .finally(() => setLoading(false));
  }, [isAdmin]);

  return (
    <AppLayout title={isAdmin ? 'Platform Analytics' : 'Accessibility Analytics'}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-ink">
            {isAdmin ? 'Platform Issue Analytics' : 'Issue Statistics & Trends'}
          </h1>
          <p className="mt-0.5 text-xs text-muted">
            {isAdmin
              ? 'Aggregated priority distribution, WCAG criteria hotspots, and scan trends across the whole platform.'
              : 'Priority distribution, WCAG criteria breakdown, and scan trends across your projects.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/issues"
            className="rounded-full border border-line bg-ivory px-4 py-2 text-xs font-bold text-ink hover:bg-cream-deep"
          >
            {isAdmin ? 'Platform Issues' : 'Issue Explorer'}
          </Link>
          <Link
            to={isAdmin ? '/admin/scans' : '/dashboard'}
            className="rounded-full bg-forest px-4 py-2 text-xs font-bold text-[var(--color-btn-fg)] hover:bg-forest-mid"
          >
            {isAdmin ? 'All Scans' : 'My Projects'}
          </Link>
        </div>
      </div>

      {error && <p role="alert" className={`${alertBox} mt-4`}>{error}</p>}
      {loading && !data && <p className="mt-4 text-sm text-muted">Loading analytics...</p>}

      {data && (
        <div className="mt-5 space-y-6">
          <AnalyticsOverview
            data={data}
            scopeLabel={isAdmin ? 'Whole Platform' : 'Across Your Projects'}
          />

          {data.categoryDistribution?.length > 0 && (
            <section className={card}>
              <h2 className="text-base font-bold text-ink">Issues by Category</h2>
              <p className="text-xs text-muted">Distribution across axe-core rule categories</p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                {data.categoryDistribution.map((c) => (
                  <Link
                    key={c.category}
                    to="/issues"
                    className="inline-flex items-center gap-2 rounded-full border border-line bg-page px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-cream-deep"
                  >
                    <span className="capitalize">{c.category}</span>
                    <span className="rounded-full bg-forest px-2 py-0.5 text-[11px] font-bold text-[var(--color-btn-fg)]">
                      {c.count}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </AppLayout>
  );
}
