import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { useAuth } from '../auth/AuthContext.jsx';
import TicketForm from '../components/TicketForm.jsx';
import { ErrorMessage, LoadingState, PageHeader } from '../components/Feedback.jsx';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge.jsx';
import { getAllowedNextStatuses } from '../api/tickets.js';
import { isValidObjectId } from '../utils/validation.js';

export default function TicketDetailsPage() {
  const { api, user } = useAuth();
  const location = useLocation();
  const { id } = useParams();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [comment, setComment] = useState('');
  const [commentError, setCommentError] = useState('');
  const [message, setMessage] = useState(location.state?.created ? 'Ticket created successfully.' : '');
  const [editing, setEditing] = useState(false);
  const [assigneeId, setAssigneeId] = useState('');
  const [assignmentError, setAssignmentError] = useState('');
  const [busyAction, setBusyAction] = useState('');

  const loadTicket = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get(`tickets/${id}`);
      setTicket(response.ticket);
      setAssigneeId(response.ticket.assignedTo || '');
    } catch (requestError) {
      setError(requestError.message || 'Ticket details could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [api, id]);

  useEffect(() => { loadTicket(); }, [loadTicket]);

  const isAdmin = user.role === 'admin';
  const isOwner = ticket?.createdBy === user.id;
  const canEdit = isAdmin || (isOwner && ticket?.status === 'Open');
  const nextStatuses = useMemo(() => ticket ? getAllowedNextStatuses(ticket.status) : [], [ticket]);

  async function saveCoreFields(values) {
    setBusyAction('edit');
    try {
      const response = await api.patch(`tickets/${id}`, values);
      setTicket(response.ticket);
      setEditing(false);
      setMessage('Ticket details updated.');
    } finally {
      setBusyAction('');
    }
  }

  async function addComment(event) {
    event.preventDefault();
    const body = comment.trim();
    if (body.length < 1 || body.length > 3000) {
      setCommentError('Comment must be 1–3000 characters.');
      return;
    }
    setCommentError('');
    setBusyAction('comment');
    try {
      const response = await api.post(`tickets/${id}/comments`, { body });
      setTicket(response.ticket);
      setComment('');
      setMessage('Comment added.');
    } catch (requestError) {
      setCommentError(requestError.message || 'Comment could not be added.');
    } finally {
      setBusyAction('');
    }
  }

  async function changeStatus(status) {
    setBusyAction('status');
    setError('');
    setMessage('');
    try {
      const response = await api.patch(`tickets/${id}/status`, { status });
      setTicket(response.ticket);
      setMessage(response.statusChanged ? `Status changed to ${status}.` : `Ticket is already ${status}.`);
    } catch (requestError) {
      setError(requestError.message || 'Status could not be changed.');
    } finally {
      setBusyAction('');
    }
  }

  async function updateAssignment(event) {
    event.preventDefault();
    const nextAssignee = assigneeId.trim();
    if (nextAssignee && !isValidObjectId(nextAssignee)) {
      setAssignmentError('Enter a valid 24-character user ID, or leave the field empty to unassign.');
      return;
    }
    setAssignmentError('');
    setBusyAction('assignment');
    try {
      const response = await api.patch(`tickets/${id}/assignment`, { assignedTo: nextAssignee || null });
      setTicket(response.ticket);
      setMessage(nextAssignee ? 'Ticket assignment updated.' : 'Ticket is unassigned.');
    } catch (requestError) {
      setAssignmentError(requestError.message || 'Assignment could not be updated.');
    } finally {
      setBusyAction('');
    }
  }

  async function deleteTicket() {
    if (!window.confirm(`Delete ${ticket.ticketId}? This cannot be undone.`)) return;
    setBusyAction('delete');
    try {
      await api.delete(`tickets/${id}`);
      navigate('/tickets', { replace: true, state: { deleted: true } });
    } catch (requestError) {
      setError(requestError.message || 'Ticket could not be deleted.');
    } finally {
      setBusyAction('');
    }
  }

  if (loading) return <LoadingState label="Loading ticket…" />;
  if (!ticket) return <><PageHeader eyebrow="Ticket" title="Ticket unavailable" /><ErrorMessage message={error || 'The requested ticket could not be found.'} onRetry={loadTicket} /><Link className="mt-5 inline-flex text-sm font-semibold text-blue-700" to="/tickets">← Back to tickets</Link></>;

  return (
    <>
      <div className="mb-5"><Link className="text-sm font-semibold text-slate-500 hover:text-blue-700" to="/tickets">← Back to tickets</Link></div>
      <PageHeader
        eyebrow={ticket.ticketId}
        title={ticket.title}
        description={`${ticket.category} · Created ${ticket.createdAt ? new Date(ticket.createdAt).toLocaleDateString() : 'recently'}`}
        action={<div className="flex items-center gap-2"><StatusBadge status={ticket.status} /><PriorityBadge priority={ticket.priority} /></div>}
      />
      {error && <div className="mb-5"><ErrorMessage message={error} onRetry={loadTicket} /></div>}
      {message && <p className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800" role="status">{message}</p>}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-950/[0.02] sm:p-7">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">Issue details</p><h2 className="mt-1 text-lg font-bold text-slate-950">Description</h2></div>
              {canEdit && !editing && <button className="button-secondary" onClick={() => setEditing(true)}>Edit details</button>}
            </div>
            {editing ? (
              <TicketForm initialValues={{ title: ticket.title, description: ticket.description, category: ticket.category, priority: ticket.priority }} submitLabel={busyAction === 'edit' ? 'Saving…' : 'Save changes'} onSubmit={saveCoreFields} />
            ) : <p className="whitespace-pre-wrap text-sm leading-7 text-slate-600">{ticket.description}</p>}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-950/[0.02] sm:p-7">
            <div className="mb-5 flex items-center justify-between">
              <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">Conversation</p><h2 className="mt-1 text-lg font-bold text-slate-950">Comments <span className="ml-1 text-sm font-medium text-slate-400">({ticket.comments.length})</span></h2></div>
            </div>
            <div className="space-y-4">
              {ticket.comments.length ? ticket.comments.map((item) => (
                <article className="rounded-xl bg-slate-50 p-4" key={item.id}>
                  <div className="flex items-center justify-between gap-3"><p className="text-xs font-semibold text-slate-800">{item.author === user.id ? 'You' : `User ${item.author?.slice(-6)}`}</p><time className="text-[11px] text-slate-400">{item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}</time></div>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{item.body}</p>
                </article>
              )) : <p className="rounded-xl bg-slate-50 px-4 py-5 text-sm text-slate-500">No comments yet. Add a note or update below.</p>}
            </div>
            <form className="mt-5 border-t border-slate-100 pt-5" onSubmit={addComment}>
              <label className="field-label" htmlFor="ticket-comment">Add a comment</label>
              <textarea className="field-control min-h-24 resize-y" id="ticket-comment" maxLength={3000} value={comment} onChange={(event) => { setComment(event.target.value); setCommentError(''); }} aria-invalid={Boolean(commentError)} aria-describedby={commentError ? 'ticket-comment-error' : 'ticket-comment-hint'} />
              <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className={commentError ? 'field-error' : 'field-hint'} id={commentError ? 'ticket-comment-error' : 'ticket-comment-hint'} role={commentError ? 'alert' : undefined}>{commentError || 'Keep your comment under 3000 characters.'}</p>
                <button className="button-secondary shrink-0" disabled={busyAction === 'comment'} type="submit">{busyAction === 'comment' ? 'Posting…' : 'Post comment'}</button>
              </div>
            </form>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-950/[0.02]">
            <h2 className="text-sm font-bold text-slate-950">Ticket information</h2>
            <dl className="mt-4 space-y-4 text-xs">
              <div className="flex justify-between gap-3"><dt className="text-slate-500">Created by</dt><dd className="font-semibold text-slate-700">{ticket.createdBy === user.id ? 'You' : `User ${ticket.createdBy.slice(-6)}`}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate-500">Assigned to</dt><dd className="font-semibold text-slate-700">{ticket.assignedTo ? `User ${ticket.assignedTo.slice(-6)}` : 'Unassigned'}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate-500">Last updated</dt><dd className="font-semibold text-slate-700">{ticket.updatedAt ? new Date(ticket.updatedAt).toLocaleDateString() : '—'}</dd></div>
            </dl>
          </section>
          {isAdmin && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-950/[0.02]">
              <h2 className="text-sm font-bold text-slate-950">Admin controls</h2>
              <div className="mt-4">
                <label className="field-label" htmlFor="ticket-status">Status</label>
                <select className="field-control" disabled={!nextStatuses.length || busyAction === 'status'} id="ticket-status" value={ticket.status} onChange={(event) => changeStatus(event.target.value)}>
                  <option value={ticket.status}>{ticket.status}</option>
                  {nextStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
                </select>
                <p className="field-hint">{ticket.status === 'Closed' ? 'Closed tickets are terminal.' : 'Choose an allowed next status.'}</p>
              </div>
              <form className="mt-5 border-t border-slate-100 pt-4" onSubmit={updateAssignment}>
                <label className="field-label" htmlFor="ticket-assignee">Assignee user ID</label>
                <input className="field-control" id="ticket-assignee" inputMode="text" maxLength={24} placeholder="24-character user ID" value={assigneeId} onChange={(event) => { setAssigneeId(event.target.value); setAssignmentError(''); }} aria-describedby="ticket-assignee-hint" aria-invalid={Boolean(assignmentError)} />
                <p className="field-hint" id="ticket-assignee-hint">Paste an existing user ID. Leave blank to clear assignment.</p>
                {assignmentError && <p className="field-error" role="alert">{assignmentError}</p>}
                <button className="button-secondary mt-3 w-full justify-center" disabled={busyAction === 'assignment'} type="submit">{busyAction === 'assignment' ? 'Saving…' : 'Save assignment'}</button>
              </form>
              <button className="mt-5 w-full rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600" disabled={busyAction === 'delete'} onClick={deleteTicket}>{busyAction === 'delete' ? 'Deleting…' : 'Delete ticket'}</button>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
