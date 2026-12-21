import { useRef, useState } from 'react';
import { ticketCategories, ticketPriorities } from '../api/tickets.js';
import { runWithSubmissionLock } from '../utils/submissionLock.js';
import { validateTicketInput } from '../utils/validation.js';
import { ErrorMessage } from './Feedback.jsx';

export default function TicketForm({ initialValues, submitLabel = 'Create ticket', onSubmit }) {
  const [values, setValues] = useState({ title: '', description: '', category: '', priority: 'Medium', ...initialValues });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submissionLock = useRef(false);

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setSubmitError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submissionLock.current) return;
    const nextErrors = validateTicketInput(values);
    setErrors(nextErrors);
    setSubmitError('');
    if (Object.keys(nextErrors).length) return;

    await runWithSubmissionLock(submissionLock, async () => {
      setIsSubmitting(true);
      try {
        await onSubmit({ title: values.title.trim(), description: values.description.trim(), category: values.category, priority: values.priority });
      } catch (error) {
        setSubmitError(error.message || 'The ticket could not be saved.');
      } finally {
        setIsSubmitting(false);
      }
    });
  }

  return (
    <form className="space-y-5" noValidate onSubmit={handleSubmit}>
      <ErrorMessage message={submitError} />
      <div>
        <label className="field-label" htmlFor="ticket-title">Title</label>
        <input className="field-control" id="ticket-title" maxLength={120} value={values.title} onChange={(event) => update('title', event.target.value)} aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? 'ticket-title-error' : 'ticket-title-hint'} />
        <p className="field-hint" id={errors.title ? 'ticket-title-error' : 'ticket-title-hint'} role={errors.title ? 'alert' : undefined}>{errors.title || 'Use 3–120 characters to summarize the issue.'}</p>
      </div>
      <div>
        <label className="field-label" htmlFor="ticket-description">Description</label>
        <textarea className="field-control min-h-36 resize-y" id="ticket-description" maxLength={5000} value={values.description} onChange={(event) => update('description', event.target.value)} aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? 'ticket-description-error' : 'ticket-description-hint'} />
        <p className="field-hint" id={errors.description ? 'ticket-description-error' : 'ticket-description-hint'} role={errors.description ? 'alert' : undefined}>{errors.description || 'Include what you tried and any useful details (10–5000 characters).'}</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="field-label" htmlFor="ticket-category">Category</label>
          <select className="field-control" id="ticket-category" value={values.category} onChange={(event) => update('category', event.target.value)} aria-invalid={Boolean(errors.category)} aria-describedby={errors.category ? 'ticket-category-error' : undefined}>
            <option value="">Select a category</option>
            {ticketCategories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
          {errors.category && <p className="field-error" id="ticket-category-error" role="alert">{errors.category}</p>}
        </div>
        <div>
          <label className="field-label" htmlFor="ticket-priority">Priority</label>
          <select className="field-control" id="ticket-priority" value={values.priority} onChange={(event) => update('priority', event.target.value)} aria-invalid={Boolean(errors.priority)} aria-describedby={errors.priority ? 'ticket-priority-error' : undefined}>
            {ticketPriorities.map((priority) => <option key={priority} value={priority}>{priority}</option>)}
          </select>
          {errors.priority && <p className="field-error" id="ticket-priority-error" role="alert">{errors.priority}</p>}
        </div>
      </div>
      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500">New tickets start with <span className="font-semibold text-slate-700">Open</span> status.</p>
        <button className="button-primary" disabled={isSubmitting} type="submit">
          {isSubmitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
