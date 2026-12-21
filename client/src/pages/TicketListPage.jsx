import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthContext.jsx';
import { ticketCategories, ticketPriorities, ticketStatuses, buildTicketQuery } from '../api/tickets.js';
import { EmptyState, ErrorMessage, LoadingState, PageHeader } from '../components/Feedback.jsx';
import TicketTable from '../components/TicketTable.jsx';

const selectClass = 'min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100';

export default function TicketListPage() {
  const { api, user } = useAuth();
  const location = useLocation();
  const [tickets, setTickets] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({ search: '', status: '', category: '', priority: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.get(`tickets?${buildTicketQuery({ ...filters, page, limit: 20 })}`)
      .then((response) => {
        if (!active) return;
        setTickets(response.tickets);
        setTotal(response.pagination.total);
      })
      .catch((requestError) => { if (active) setError(requestError.message || 'Tickets could not be loaded.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [api, filters, page]);

  function updateFilter(field, value) {
    setPage(1);
    setFilters((current) => ({ ...current, [field]: value }));
  }

  function search(event) {
    event.preventDefault();
    updateFilter('search', searchInput.trim());
  }

  const totalPages = Math.max(1, Math.ceil(total / 20));
  return (
    <>
      <PageHeader
        eyebrow={user.role === 'admin' ? 'Administration' : 'Requests'}
        title={user.role === 'admin' ? 'Ticket queue' : 'My tickets'}
        description={user.role === 'admin' ? 'Search and review requests across the organization.' : 'Search and filter your submitted support requests.'}
        action={<Link className="button-primary" to="/tickets/new"><span aria-hidden="true">＋</span> New ticket</Link>}
      />
      {location.state?.deleted && <p className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800" role="status">Ticket deleted.</p>}
      <section className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-950/[0.02]" aria-label="Ticket filters">
        <form className="grid gap-3 lg:grid-cols-[minmax(200px,1.4fr)_repeat(3,minmax(140px,0.7fr))_auto]" onSubmit={search}>
          <div>
            <label className="field-label sr-only" htmlFor="ticket-search">Search tickets</label>
            <input className={selectClass + ' w-full px-3.5'} id="ticket-search" maxLength={100} placeholder="Search by title, ID, or description" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} />
          </div>
          <select aria-label="Filter by status" className={selectClass} value={filters.status} onChange={(event) => updateFilter('status', event.target.value)}>
            <option value="">All statuses</option>{ticketStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
          <select aria-label="Filter by category" className={selectClass} value={filters.category} onChange={(event) => updateFilter('category', event.target.value)}>
            <option value="">All categories</option>{ticketCategories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
          <select aria-label="Filter by priority" className={selectClass} value={filters.priority} onChange={(event) => updateFilter('priority', event.target.value)}>
            <option value="">All priorities</option>{ticketPriorities.map((priority) => <option key={priority} value={priority}>{priority}</option>)}
          </select>
          <button className="button-secondary justify-center" type="submit">Search</button>
        </form>
      </section>
      <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
        <p>{total} {total === 1 ? 'ticket' : 'tickets'} found</p>
        {total > 0 && <p>Page {page} of {totalPages}</p>}
      </div>
      {error && <div className="mb-4"><ErrorMessage message={error} /></div>}
      {loading ? <LoadingState label="Loading tickets…" /> : error ? null : tickets.length ? <TicketTable tickets={tickets} /> : <EmptyState title="No matching tickets" description="Try broadening your search or clearing one or more filters." />}
      {!loading && !error && total > 0 && (
        <nav className="mt-5 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3" aria-label="Ticket pagination">
          <p className="text-xs text-slate-500">Page {page} of {totalPages}</p>
          <div className="flex gap-2">
            <button className="button-secondary" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button>
            <button className="button-secondary" disabled={page >= totalPages} onClick={() => setPage((current) => current + 1)}>Next</button>
          </div>
        </nav>
      )}
    </>
  );
}
