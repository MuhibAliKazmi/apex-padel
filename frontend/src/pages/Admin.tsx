import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { clsx } from 'clsx';

const tabs = [
  { to: '/admin/overview', label: 'Overview' },
  { to: '/admin/schedule', label: 'Schedule & bookings' },
  { to: '/admin/customers', label: 'Customers' },
  { to: '/admin/settings', label: 'Settings' },
  { to: '/admin/reports', label: 'Reports' },
];

export function Admin() {
  const { user } = useAuth();
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div>
        <h1 className="page-title">Club control room</h1>
        <p className="page-sub">
          {user?.role === 'SUPER_ADMIN' ? 'Super admin' : 'Staff'} access · every action is audited
        </p>
      </div>

      <nav className="mt-8 flex flex-wrap gap-2 border-b border-surface-3">
        {tabs.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            className={({ isActive }) =>
              clsx(
                'border-b-2 px-4 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'border-court-400 text-court-300'
                  : 'border-transparent text-slate-400 hover:text-white',
              )
            }
          >
            {t.label}
          </NavLink>
        ))}
      </nav>

      <div className="py-8">
        <Outlet />
      </div>
    </div>
  );
}