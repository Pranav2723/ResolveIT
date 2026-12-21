import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext.jsx';
import { validateCredentials } from '../utils/validation.js';
import { ErrorMessage } from '../components/Feedback.jsx';

function AuthFrame({ title, description, children, alternate }) {
  return (
    <main className="min-h-screen bg-white lg:grid lg:grid-cols-[1.02fr_0.98fr]">
      <section className="relative hidden overflow-hidden bg-[#102541] px-12 py-12 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">
        <div className="absolute -right-24 -top-24 size-96 rounded-full border border-white/10" aria-hidden="true" />
        <div className="absolute -right-10 -top-10 size-64 rounded-full border border-white/10" aria-hidden="true" />
        <Link className="relative flex items-center gap-3" to="/login">
          <span className="flex size-11 items-center justify-center rounded-xl bg-blue-500 text-sm font-black">R</span>
          <span className="text-lg font-bold tracking-tight">ResolveIT</span>
        </Link>
        <div className="relative max-w-xl pb-12">
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-blue-300">IT support, made clear</p>
          <h1 className="text-4xl font-bold leading-tight tracking-tight xl:text-5xl">Keep your team moving with a better helpdesk.</h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-slate-300">Raise an issue, follow its progress and stay connected with the people working on it.</p>
          <div className="mt-10 flex items-center gap-3 text-xs font-medium text-slate-300">
            <span className="flex size-8 items-center justify-center rounded-full bg-white/10 text-blue-200" aria-hidden="true">✓</span>
            Clear updates from request to resolution
          </div>
        </div>
        <p className="relative text-xs text-slate-400">ResolveIT Support Portal</p>
      </section>
      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-9 lg:hidden">
            <Link className="inline-flex items-center gap-3" to="/login">
              <span className="flex size-10 items-center justify-center rounded-xl bg-blue-700 text-sm font-black text-white">R</span>
              <span className="text-base font-bold text-slate-950">ResolveIT</span>
            </Link>
          </div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Support portal</p>
          <h2 className="text-3xl font-bold tracking-tight text-slate-950">{title}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
          <div className="mt-7">{children}</div>
          <p className="mt-7 text-center text-sm text-slate-500">{alternate}</p>
        </div>
      </section>
    </main>
  );
}

function AuthForm({ mode }) {
  const isRegister = mode === 'register';
  const { login, register, isAuthenticated, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [requestError, setRequestError] = useState('');
  const [busy, setBusy] = useState(false);

  if (isAuthenticated) return <Navigate replace to={user.role === 'admin' ? '/admin' : '/dashboard'} />;

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setRequestError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validateCredentials(values, mode);
    setErrors(nextErrors);
    setRequestError('');
    if (Object.keys(nextErrors).length) return;
    setBusy(true);
    try {
      const authenticatedUser = await (isRegister ? register(values) : login({ email: values.email, password: values.password }));
      const fallback = authenticatedUser.role === 'admin' ? '/admin' : '/dashboard';
      navigate(location.state?.from || fallback, { replace: true });
    } catch (error) {
      setRequestError(error.message || 'Authentication could not be completed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="space-y-5" noValidate onSubmit={handleSubmit}>
      <ErrorMessage message={requestError} />
      {isRegister && (
        <div>
          <label className="field-label" htmlFor="auth-name">Full name</label>
          <input autoComplete="name" className="field-control" id="auth-name" maxLength={80} value={values.name} onChange={(event) => update('name', event.target.value)} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'auth-name-error' : undefined} />
          {errors.name && <p className="field-error" id="auth-name-error" role="alert">{errors.name}</p>}
        </div>
      )}
      <div>
        <label className="field-label" htmlFor="auth-email">Work email</label>
        <input autoComplete="email" className="field-control" id="auth-email" maxLength={254} type="email" value={values.email} onChange={(event) => update('email', event.target.value)} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'auth-email-error' : undefined} />
        {errors.email && <p className="field-error" id="auth-email-error" role="alert">{errors.email}</p>}
      </div>
      <div>
        <label className="field-label" htmlFor="auth-password">Password</label>
        <input autoComplete={isRegister ? 'new-password' : 'current-password'} className="field-control" id="auth-password" type="password" value={values.password} onChange={(event) => update('password', event.target.value)} aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'auth-password-error' : 'auth-password-hint'} />
        <p className={errors.password ? 'field-error' : 'field-hint'} id={errors.password ? 'auth-password-error' : 'auth-password-hint'} role={errors.password ? 'alert' : undefined}>{errors.password || (isRegister ? 'At least 12 characters; maximum 72 UTF-8 bytes.' : 'Enter the password for your account.')}</p>
      </div>
      <button className="button-primary w-full justify-center" disabled={busy} type="submit">{busy ? 'Please wait…' : isRegister ? 'Create employee account' : 'Sign in'}</button>
      {isRegister && <p className="text-center text-xs leading-5 text-slate-500">Public registration creates an employee account. Administrator access is assigned separately.</p>}
    </form>
  );
}

export function LoginPage() {
  return <AuthFrame title="Welcome back" description="Sign in to view and manage your IT support requests." alternate={<>New to ResolveIT? <Link className="font-semibold text-blue-700 hover:text-blue-900" to="/register">Create an account</Link></>}><AuthForm mode="login" /></AuthFrame>;
}

export function RegisterPage() {
  return <AuthFrame title="Create your account" description="Get access to your team’s IT support workspace." alternate={<>Already have an account? <Link className="font-semibold text-blue-700 hover:text-blue-900" to="/login">Sign in</Link></>}><AuthForm mode="register" /></AuthFrame>;
}
