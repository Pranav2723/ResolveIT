import { NavLink, Outlet, Link } from 'react-router';
import { useAuth } from '../auth/AuthContext.jsx';
import { navigationItemsForRole } from './navigation.js';

const linkBase = 'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';
const linkState = ({ isActive }) => `${linkBase} ${isActive ? 'bg-blue-50 text-blue-800' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`;

export function SidebarNavigation({ role }) {
  const links = navigationItemsForRole(role);
  return (
    <nav aria-label="Main navigation" className="space-y-1">
      {links.map((link) => (
        <NavLink end className={linkState} key={link.to} to={link.to}>
          <span className="w-5 text-center text-base" aria-hidden="true">{link.icon}</span>{link.label}
        </NavLink>
      ))}
      <NavLink className={linkState} to="/tickets/new">
        <span className="w-5 text-center text-base" aria-hidden="true">＋</span>New ticket
      </NavLink>
    </nav>
  );
}

function Brand() {
  return (
    <Link className="flex items-center gap-3" to="/">
      <span className="flex size-10 items-center justify-center rounded-xl bg-blue-700 text-sm font-black tracking-tight text-white shadow-sm">R</span>
      <span>
        <span className="block text-base font-bold tracking-tight text-slate-950">ResolveIT</span>
        <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Helpdesk portal</span>
      </span>
    </Link>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const initial = user?.name?.trim()?.[0]?.toUpperCase() || 'U';
  return (
    <div className="min-h-screen bg-[#f4f7fb] md:flex">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 bg-white px-5 py-7 md:flex md:flex-col">
        <Brand />
        <div className="mt-10">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Workspace</p>
          <SidebarNavigation role={user.role} />
        </div>
        <div className="mt-auto rounded-2xl border border-slate-100 bg-slate-50 p-4">
          <p className="text-xs font-semibold text-slate-800">Need help?</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">Create a ticket and the IT team will take a look.</p>
          <Link className="mt-3 inline-flex text-xs font-bold text-blue-700 hover:text-blue-900" to="/tickets/new">Submit a request <span aria-hidden="true">→</span></Link>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="border-b border-slate-200/80 bg-white px-4 py-3 sm:px-7 md:px-10">
          <div className="flex items-center justify-between gap-4">
            <div className="md:hidden"><Brand /></div>
            <div className="hidden text-xs font-medium text-slate-400 md:block">IT SERVICES <span className="px-1 text-slate-300">/</span> WORKSPACE</div>
            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold text-slate-800">{user.name}</p>
                <p className="mt-0.5 text-[10px] capitalize text-slate-500">{user.role}</p>
              </div>
              <div className="flex size-9 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-800" aria-label={`${user.name} profile`}>{initial}</div>
              <button className="rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-blue-600" onClick={logout}>Sign out</button>
            </div>
          </div>
          <div className="mt-3 md:hidden">
            <SidebarNavigation role={user.role} />
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-7 sm:py-9 md:px-10" id="main-content">
          <Outlet />
        </main>
        <footer className="px-4 pb-6 text-center text-[11px] text-slate-400 sm:px-7 md:px-10">ResolveIT IT Helpdesk <span className="px-1">·</span> Internal support workspace</footer>
      </div>
    </div>
  );
}
