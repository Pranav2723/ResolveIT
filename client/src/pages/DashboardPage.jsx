import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext.jsx';
import TicketTable from '../components/TicketTable.jsx';
import { ErrorMessage, LoadingState, PageHeader } from '../components/Feedback.jsx';
import { ticketStatuses } from '../api/tickets.js';

function StatCard({ label, value, note, tone }) {
  const tones = {
    blue: 'bg-blue-50 text-blue-700',
    amber: 'bg-amber-50 text-amber-800',
    green: 'bg-emerald-50 text-emerald-800',
    slate: 'bg-slate-100 text-slate-600',
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-950/[0.02]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-slate-500">{label}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">{value}</p>
        </div>
        <span className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold ${tones[tone]}`}>{note}</span>
      </div>
    </div>
  );
}

export default function DashboardPage({ role }) {
  const { user, api } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const statusResults = await Promise.all(ticketStatuses.map((status) => {
        const params = new URLSearchParams({ status, limit: '1' });
        return api.get(`tickets?${params}`);
      }));
      const recent = await api.get('tickets?limit=5&sortBy=updatedAt&sortOrder=desc');
      const counts = Object.fromEntries(ticketStatuses.map((status, index) => [status, statusResults[index].pagination.total]));
      setData({ counts, recent: recent.tickets, total: recent.pagination.total });
    } catch (requestError) {
      setError(requestError.message || 'The dashboard could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => { loadDashboard(); }, [loadDashboard, reloadKey]);

  const admin = role === 'admin';
  return (
    <>
      <PageHeader
        eyebrow={admin ? 'Administration' : 'Employee workspace'}
        title={`Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, ${user.name.split(' ')[0]}.`}
        description={admin ? 'Review the support queue and keep requests moving through their next step.' : 'Track your IT requests and stay up to date on the work in progress.'}
        action={<Link className="button-primary" to="/tickets/new"><span aria-hidden="true">＋</span> Create ticket</Link>}
      />
      {error && <div className="mb-5"><ErrorMessage message={error} onRetry={() => setReloadKey((key) => key + 1)} /></div>}
      {loading && !data ? <LoadingState label="Loading your workspace…" /> : data && (
        <>
          <section aria-label="Ticket summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label={admin ? 'All tickets' : 'Your tickets'} value={data.total} note="Current queue" tone="blue" />
            <StatCard label="Open" value={data.counts.Open} note="Needs attention" tone="blue" />
            <StatCard label="In progress" value={data.counts['In Progress']} note="Being worked on" tone="amber" />
            <StatCard label="Resolved or closed" value={data.counts.Resolved + data.counts.Closed} note="Completed" tone="green" />
          </section>
          <section className="mt-9">
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-950">{admin ? 'Recently updated' : 'Your recent tickets'}</h2>
                <p className="mt-1 text-sm text-slate-500">A quick look at the latest activity.</p>
              </div>
              <Link className="text-sm font-semibold text-blue-700 hover:text-blue-900" to="/tickets">View all <span aria-hidden="true">→</span></Link>
            </div>
            <TicketTable tickets={data.recent} emptyTitle="No tickets yet" emptyDescription="When a request is submitted, it will appear here." />
          </section>
        </>
      )}
      {!loading && !data && !error && <p className="text-sm text-slate-500">No dashboard data is available.</p>}
    </>
  );
}
