import { Link } from 'react-router';
import { EmptyState } from './Feedback.jsx';
import { PriorityBadge, StatusBadge } from './StatusBadge.jsx';

export default function TicketTable({ tickets, emptyTitle = 'No tickets found', emptyDescription = 'Try changing your filters or create a ticket to get started.' }) {
  if (!tickets.length) return <EmptyState title={emptyTitle} description={emptyDescription} />;
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-950/[0.02]">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-100 text-left">
          <thead className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
            <tr>
              <th scope="col" className="px-5 py-3.5">Ticket</th>
              <th scope="col" className="px-5 py-3.5">Category</th>
              <th scope="col" className="px-5 py-3.5">Priority</th>
              <th scope="col" className="px-5 py-3.5">Status</th>
              <th scope="col" className="px-5 py-3.5">Updated</th>
              <th scope="col" className="px-5 py-3.5"><span className="sr-only">View</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tickets.map((ticket) => (
              <tr className="transition-colors hover:bg-slate-50/70" key={ticket.id}>
                <td className="max-w-sm px-5 py-4">
                  <Link className="group block" to={`/tickets/${ticket.id}`}>
                    <span className="block truncate text-sm font-semibold text-slate-900 group-hover:text-blue-700">{ticket.title}</span>
                    <span className="mt-1 block text-xs text-slate-500">{ticket.ticketId}</span>
                  </Link>
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">{ticket.category}</td>
                <td className="whitespace-nowrap px-5 py-4"><PriorityBadge priority={ticket.priority} /></td>
                <td className="whitespace-nowrap px-5 py-4"><StatusBadge status={ticket.status} /></td>
                <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">{ticket.updatedAt ? new Date(ticket.updatedAt).toLocaleDateString() : '—'}</td>
                <td className="whitespace-nowrap px-5 py-4 text-right">
                  <Link className="rounded-lg px-2 py-1 text-sm font-semibold text-blue-700 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600" to={`/tickets/${ticket.id}`}>Open<span className="sr-only"> {ticket.ticketId}</span></Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
