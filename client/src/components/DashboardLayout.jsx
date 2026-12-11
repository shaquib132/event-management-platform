import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { CalendarDays, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import SafeImage from './common/SafeImage';
import { assetUrl } from './workspace/workspaceUtils';

function Avatar({ org, size = 'h-9 w-9' }) {
  const initial = (
    <div className={`${size} flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-bold text-white`}>
      {org?.name?.charAt(0).toUpperCase()}
    </div>
  );
  return <SafeImage src={assetUrl(org?.logo)} className={`${size} shrink-0 rounded-full border border-slate-200 object-cover`} fallback={initial} />;
}

export default function DashboardLayout() {
  const { org, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`;

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link to="/dashboard" className="flex items-center gap-2.5 px-5 py-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-600/30"><CalendarDays className="h-5 w-5" /></span>
        <span className="text-lg font-bold tracking-tight text-slate-900">EventHub</span>
      </Link>

      <nav className="flex-1 space-y-1 px-3 pt-2">
        <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">Menu</p>
        <NavLink to="/dashboard" end className={navClass} onClick={() => setOpen(false)}>
          <LayoutDashboard className="h-4 w-4" /> Dashboard
        </NavLink>
      </nav>

      <div className="m-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
        <div className="flex items-center gap-3">
          <Avatar org={org} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{org?.name}</p>
            <p className="truncate text-xs text-slate-500">{org?.email}</p>
          </div>
        </div>
        <button onClick={handleLogout} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100">
          <LogOut className="h-4 w-4" /> Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-slate-200 bg-white lg:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-72 bg-white shadow-2xl">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(!open)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100" aria-label="Menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <span className="font-bold text-slate-900">EventHub</span>
          <Avatar org={org} />
        </header>

        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
