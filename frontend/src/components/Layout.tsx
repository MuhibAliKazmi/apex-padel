import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { clsx } from 'clsx';

function navLinkClass({ isActive }: { isActive: boolean }) {
  return clsx(
    'text-sm font-medium transition-colors',
    isActive ? 'text-court-300' : 'text-slate-300 hover:text-white',
  );
}

function Wordmark() {
  return (
    <Link to="/" className="flex items-baseline gap-1">
      <span className="font-display text-xl font-bold uppercase tracking-[0.06em] text-white">Apex</span>
      <span className="font-display text-xl font-bold uppercase tracking-[0.06em] text-court-400">Padel</span>
    </Link>
  );
}

export function Layout() {
  const { user, isStaff, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [venue, setVenue] = useState<{ tagline?: string; phone?: string; email?: string; address?: string; timezone?: string; name?: string; operatingHours?: { openTime: string; closeTime: string } }>({});
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    api.venue
      .info()
      .then(setVenue)
      .catch(() => {
        /* footer falls back to the brand statement below */
      });
  }, []);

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
          className="text-sm font-medium text-amber-300/90 transition-colors hover:text-amber-200"
          onClick={() => setOpen(false)}
        >
          Admin
        </NavLink>
      )}
    </>
  );

  const hours = venue.operatingHours
    ? `${venue.operatingHours.openTime} – ${venue.operatingHours.closeTime}`
    : '08:00 – 23:00';

  const auth = user ? (
    <div className="flex items-center gap-2">
      <Link to="/dashboard" className="btn-outline hidden sm:inline-flex">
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
        Sign out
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

  const themeButton = (
    <button
      className="btn-ghost p-2"
      onClick={toggle}
      aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-surface-3 bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Wordmark />
          <nav className="hidden items-center gap-6 md:flex">{links}</nav>
          <div className="flex items-center gap-2">
            {themeButton}
            <div className="hidden md:block">{auth}</div>
          </div>
          <button className="md:hidden p-2 text-slate-300" onClick={() => setOpen((v) => !v)} aria-label="Menu">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {open && (
          <div className="border-t border-surface-3 bg-surface-2 px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-4">{links}</nav>
            <div className="mt-4 flex items-center gap-2">{auth}</div>
          </div>
        )}
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-surface-3 bg-surface-2/40 py-12">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
          <div>
            <Wordmark />
            <p className="mt-3 max-w-xs text-sm text-slate-400">
              {venue.tagline ?? 'Four championship padel courts. Premium surface, floodlit nights, club-house service.'}
            </p>
            <p className="mt-3 text-sm text-slate-500">
              Open {hours} ({venue.timezone ?? 'venue local time'})
            </p>
          </div>
          <div className="flex flex-col gap-2 text-sm text-slate-400">
            <Link to="/courts" className="hover:text-court-300">Courts</Link>
            <Link to="/pricing" className="hover:text-court-300">Pricing</Link>
            <Link to="/book" className="hover:text-court-300">Book a court</Link>
            <Link to="/terms" className="hover:text-court-300">Terms</Link>
            <Link to="/privacy" className="hover:text-court-300">Privacy</Link>
            {isStaff && <Link to="/admin" className="hover:text-amber-200">Admin</Link>}
          </div>
          <div className="flex flex-col gap-1 text-sm text-slate-400">
            {venue.phone && <span>Call: {venue.phone}</span>}
            {venue.email && <span>Email: {venue.email}</span>}
            {venue.address && <span>{venue.address}</span>}
          </div>
        </div>
        <p className="mt-10 text-center text-xs text-slate-600">
          © {new Date().getFullYear()} {venue.name ?? 'Apex Padel'}. All times shown in venue local time.
        </p>
      </footer>
    </div>
  );
}