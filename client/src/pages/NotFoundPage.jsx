import { Link } from 'react-router';

export default function NotFoundPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#f4f7fb] px-5">
      <div className="max-w-md text-center">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">404 · Page not found</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">This page isn’t here.</h1>
        <p className="mt-3 text-sm leading-6 text-slate-500">The link may be out of date or the address may be incorrect.</p>
        <Link className="button-primary mt-6" to="/">Return to your workspace</Link>
      </div>
    </main>
  );
}
