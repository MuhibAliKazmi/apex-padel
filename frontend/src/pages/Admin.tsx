import { NavLink, Outlet } from 'react-router-dom';
import { BarChart3, CalendarDays, LayoutDashboard, Settings, UserRound, ShieldCheck } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { clsx } from 'clsx';

const tabs = [
  { to: '/admin/overview', label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/schedule', label: 'Schedule & bookings', icon: CalendarDays },
  { to: '/admin/customers', label: 'Customers', icon: UserRound },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
];

export function Admin() {
  const { user } = useAuth();
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
          <ShieldCheck size={20} />
        </span>
        <div>
          <h1 className="page-title">Club control room</h1>
          <p className="muted">{user?.role === 'SUPER_ADMIN' ? 'Super admin' : 'Staff'} access · actions are audited</p>
        </div>
      </div>

      <nav className="mt-8 flex flex-wrap gap-2 border-b border-slate-800">
        {tabs.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-2 rounded-t-lg border-b-2 px-4 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'border-brand-400 text-brand-300'
                  : 'border-transparent text-slate-400 hover:text-white',
              )
            }
          >
            <t.icon size={15} /> {t.label}
          </NavLink>
        ))}
      </nav>

      <div className="py-8">
        <Outlet />
      </div>
    </div>
  );
}