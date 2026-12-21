import { useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext.jsx';
import TicketForm from '../components/TicketForm.jsx';
import { PageHeader } from '../components/Feedback.jsx';

export default function TicketFormPage() {
  const { api } = useAuth();
  const navigate = useNavigate();

  async function createTicket(values) {
    const response = await api.post('tickets', values);
    navigate(`/tickets/${response.ticket.id}`, { replace: true, state: { created: true } });
  }

  return (
    <>
      <PageHeader eyebrow="New request" title="Create a ticket" description="Share the details of the issue so the IT team can help resolve it." />
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-950/[0.02] sm:p-8">
        <TicketForm onSubmit={createTicket} />
      </div>
    </>
  );
}
