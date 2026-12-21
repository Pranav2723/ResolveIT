const statusClasses = {
  Open: 'bg-blue-50 text-blue-700 ring-blue-600/15',
  'In Progress': 'bg-amber-50 text-amber-800 ring-amber-600/20',
  Resolved: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  Closed: 'bg-slate-100 text-slate-600 ring-slate-500/15',
};

export function StatusBadge({ status }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusClasses[status] || statusClasses.Closed}`}>{status}</span>;
}

export function PriorityBadge({ priority }) {
  const styles = {
    Low: 'text-slate-500',
    Medium: 'text-blue-700',
    High: 'text-amber-700',
    Critical: 'text-rose-700',
  };
  return <span className={`text-xs font-semibold ${styles[priority] || 'text-slate-500'}`}>{priority}</span>;
}
