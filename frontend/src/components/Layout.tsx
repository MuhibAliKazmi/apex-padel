import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, Menu, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../lib/auth';
import { clsx } from 'clsx';

function navLinkClass({ isActive }: { isActive: boolean }) {
  return clsx(
    'text-sm font-medium transition-colors',
    isActive ? 'text-brand-300' : 'text-slate-300 hover:text-white',
  );
}

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500 text-brand-950 text-lg font-black tracking-tighter">
        A
      </span>
      <span className="font-display text-lg font-bold tracking-tight text-white">
        APEX<span className="text-brand-400">PADEL</span>
      </span>
    </Link>
  );
}

export function Layout() {
  const { user, isStaff, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const links = (
    <>
      <NavLink to="/courts" className={navLinkClass} onClick={() => setOpen(false)}>
        Courts
      </NavLink>
      <NavLink to="/pricing" className={navLinkClass} onClick={() => setOpen(false)}>
        Pricing
      </NavLink>
      <NavLink to="/contact" className={navLinkClass} onClick={() => setOpen(false)}>
        Contact
      </NavLink>
      {user && (
        <NavLink to="/dashboard" className={navLinkClass} onClick={() => setOpen(false)}>
          My Bookings
        </NavLink>
      )}
      {isStaff && (
        <NavLink
          to="/admin"
          className="flex items-center gap-1 text-sm font-medium text-amber-300/90 hover:text-amber-200"
          onClick={() => setOpen(false)}
        >
          <ShieldCheck size={15} /> Admin
        </NavLink>
      )}
    </>
  );

  const auth = user ? (
    <div className="flex items-center gap-2">
      <Link to="/dashboard" className="btn-outline hidden sm:inline-flex">
        <LayoutDashboard size={15} />
        {user.firstName}
      </Link>
      <button
        className="btn-ghost"
        onClick={async () => {
          await signOut();
          navigate('/');
        }}
        title="Sign out"
      >
        <LogOut size={15} />
      </button>
    </div>
  ) : (
    <div className="flex items-center gap-2">
      <Link to="/login" className="btn-ghost">
        Sign in
      </Link>
      <Link to="/register" className="btn-primary">
        Book now
      </Link>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Brand />
          <nav className="hidden items-center gap-6 md:flex">{links}</nav>
          <div className="hidden md:block">{auth}</div>
          <button className="md:hidden text-slate-300 p-2" onClick={() => setOpen((v) => !v)} aria-label="Menu">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {open && (
          <div className="border-t border-slate-800 bg-surface-2 px-4 py-4 md:hidden animate-fade-in">
            <nav className="flex flex-col gap-4">{links}</nav>
            <div className="mt-4 flex items-center gap-2">{auth}</div>
          </div>
        )}
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-slate-800/80 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <Brand />
            <p className="mt-2 max-w-sm text-sm text-slate-500">
              Four championship padel courts. Premium surface, floodlit nights,
              club-house service. Booked in under a minute.
            </p>
          </div>
          <div className="flex flex-col gap-2 text-sm text-slate-400">
            <Link to="/courts" className="hover:text-brand-300">Courts</Link>
            <Link to="/pricing" className="hover:text-brand-300">Pricing</Link>
            <Link to="/book" className="hover:text-brand-300">Book a court</Link>
            {isStaff && <Link to="/admin" className="hover:text-amber-200">Admin</Link>}
          </div>
        </div>
        <p className="mt-8 text-center text-xs text-slate-600">
          © {new Date().getFullYear()} Apex Padel Club. All times shown in venue local time.
        </p>
      </footer>
    </div>
  );
}