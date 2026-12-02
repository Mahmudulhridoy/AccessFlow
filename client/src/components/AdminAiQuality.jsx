import { useEffect, useState } from 'react';
import api from '../api/axios';
import { alertBox } from '../utils/ui';
import AppLayout from './AppLayout';
import { ChartCard, Donut, HBars } from './Charts';

const REASON_LABELS = {
  WRONG_FIX: 'Wrong fix',
  NOT_APPLICABLE: 'Does not apply',
  TOO_VAGUE: 'Too vague',
  CODE_DOES_NOT_WORK: 'Code does not work',
  OTHER: 'Other',
};

const pct = (n) => (n === null ? '–' : `${Math.round(n * 100)}%`);

function Tile({ label, value, note }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
      <p className="text-[12px] font-bold uppercase tracking-widest text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold leading-none">{value}</p>
      {note && <p className="mt-1.5 text-[12px] text-muted">{note}</p>}
    </div>
  );
}

// Read-only. Shows what users thought of the AI explanations. These are opinions, not proof that a fix is correct.
export default function AdminAiQuality() {
  const [s, setS] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadFeedback = () => {
    setLoading(true);
    setError('');
    api.get('/admin/ai-feedback')
      .then((r) => setS(r.data.summary))
      .catch((err) => {
        if (err.response?.status === 403) {
          setError('Access Denied: You must be signed in as an Administrator (ADMIN role) to view AI Quality metrics.');
        } else {
          setError(err.response?.data?.error || 'Could not load the feedback summary. Please verify server connection.');
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadFeedback();
  }, []);

  const rate = (b) => (b.helpful + b.notHelpful ? b.helpful / (b.helpful + b.notHelpful) : null);

  return (
    <AppLayout title="AI Quality">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold">AI suggestion quality</h1>
          <p className="mt-1 max-w-2xl text-muted">
            How users rated the explanations and fix suggestions. Ratings are opinions from the people who tried the fixes; they are a
            useful signal, not proof that a fix is correct.
          </p>
        </div>
        <button
          type="button"
          onClick={loadFeedback}
          className="rounded-xl border border-line bg-white px-3.5 py-1.5 text-xs font-bold text-ink shadow-xs hover:bg-page"
        >
          Refresh
        </button>
      </div>
      {error && (
        <div role="alert" className={`${alertBox} mt-4`}>
          <p className="font-bold">{error}</p>
          <button
            type="button"
            onClick={loadFeedback}
            className="mt-2 inline-block text-xs font-bold underline"
          >
            Try again
          </button>
        </div>
      )}
      {loading && !error && <p className="mt-4 text-muted">Loading...</p>}

      {s && s.total === 0 && (
        <p className="mt-5 rounded-2xl border border-line bg-white p-6 text-muted">No ratings yet. Ask users to rate the suggestions on a scan report.</p>
      )}

      {s && s.total > 0 && (
        <>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Tile label="Ratings" value={s.total} />
            <Tile label="Helpful" value={pct(s.helpfulRate)} note={`${s.helpful} helpful · ${s.notHelpful} not helpful`} />
            <Tile label="AI (Gemini) helpful" value={pct(rate(s.bySource.LLM))} note={`${s.bySource.LLM.helpful + s.bySource.LLM.notHelpful} ratings`} />
            <Tile label="Scanner guidance helpful" value={pct(rate(s.bySource.AXE_FALLBACK))} note={`${s.bySource.AXE_FALLBACK.helpful + s.bySource.AXE_FALLBACK.notHelpful} ratings`} />
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-3">
            <ChartCard title="Overall" subtitle="Helpful vs not helpful">
              <Donut
                data={[{ name: 'Helpful', value: s.helpful, color: '#12b76a' }, { name: 'Not helpful', value: s.notHelpful, color: '#d92d20' }]}
                centerValue={pct(s.helpfulRate)}
                centerLabel="helpful"
              />
            </ChartCard>
            <ChartCard title="Why it was not helpful" subtitle="Reasons chosen by users">
              <HBars
                data={Object.entries(REASON_LABELS).map(([k, name]) => ({ name, value: s.reasons[k] || 0, color: '#d92d20' }))}
                height={200}
              />
            </ChartCard>
            <ChartCard title="Rules that need work" subtitle="Most 'not helpful' ratings">
              {s.worstRules.length === 0 ? (
                <p className="mt-3 text-[13px] text-muted">No negative ratings yet.</p>
              ) : (
                <HBars data={s.worstRules.map((r) => ({ name: r.ruleId, value: r.notHelpful, color: '#f79009' }))} height={Math.max(120, s.worstRules.length * 34)} />
              )}
            </ChartCard>
          </div>

          <section className="mt-5 rounded-2xl border border-line bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold">Recent comments</h2>
            {s.recentComments.length === 0 ? (
              <p className="mt-2 text-muted">No comments yet.</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {s.recentComments.map((c, i) => (
                  <li key={i} className="rounded-xl bg-page p-3 text-[13px]">
                    <p className="text-muted">
                      {c.rating === 'HELPFUL' ? 'Helpful' : 'Not helpful'}
                      {c.reason ? ` · ${REASON_LABELS[c.reason] || c.reason}` : ''}
                      {c.ruleId ? ` · ${c.ruleId}` : ''} · {new Date(c.createdAt).toLocaleDateString()}
                    </p>
                    <p className="mt-1">{c.comment}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </AppLayout>
  );
}
