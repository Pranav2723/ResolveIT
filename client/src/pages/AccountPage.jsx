import { useAuth } from '../auth/AuthContext.jsx';
import { PageHeader } from '../components/Feedback.jsx';

export default function AccountPage() {
  const { user } = useAuth();
  const fields = [
    ['Full name', user.name],
    ['Email address', user.email],
    ['Account role', user.role === 'admin' ? 'Administrator' : 'Employee'],
    ['Member since', user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Not available'],
  ];

  return (
    <>
      <PageHeader eyebrow="Your account" title="Profile" description="Review the account details used in your ResolveIT workspace." />
      <section className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-950/[0.02] sm:p-7" aria-label="Profile details">
        <dl className="divide-y divide-slate-100">
          {fields.map(([label, value]) => (
            <div className="grid gap-1 py-4 sm:grid-cols-[10rem_1fr] sm:gap-4" key={label}>
              <dt className="text-xs font-semibold text-slate-500">{label}</dt>
              <dd className="break-words text-sm font-medium text-slate-800">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs leading-5 text-slate-400">Profile editing is not available in the current API.</p>
      </section>
    </>
  );
}
