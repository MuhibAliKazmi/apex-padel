import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, Moon, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { clsx } from 'clsx';

function navLinkClass({ isActive }: { isActive: boolean }, overlay: boolean) {
  if (overlay) {
    return clsx(
      'nav-underline uppercase tracking-[0.14em] text-[13px] font-semibold text-duskm transition-colors hover:text-dusk',
      isActive && 'text-dusk',
    );
  }
  return clsx(
    'nav-underline text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-300 transition-colors hover:text-white',
    isActive && 'text-white',
  );
}

function Wordmark({ overlay }: { overlay: boolean }) {
  return (
    <Link to="/" className="group flex items-baseline gap-2">
      <span className={clsx('font-display text-2xl font-extrabold uppercase tracking-tight', overlay ? 'text-dusk' : 'text-white')}>
        Apex
      </span>
      <span className="meta hidden text-court-400 sm:inline-block">Padel Club</span>
    </Link>
  );
}

export function Layout() {
  const { user, isStaff, signOut } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [venue, setVenue] = useState<{ name?: string; tagline?: string; phone?: string; email?: string; address?: string; timezone?: string; operatingHours?: { openTime: string; closeTime: string } }>({});
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  const onHome = pathname === '/';
  const overlay = onHome && !scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 56);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    api.venue
      .info()
      .then(setVenue)
      .catch(() => {
        /* footer falls back to the brand statement below */
      });
  }, []);

  useEffect(() => {
    setOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const close = () => setMenuOpen(false);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [menuOpen]);

  const links = (
    <>
      <NavLink to="/courts" className={({ isActive }) => navLinkClass({ isActive }, overlay)} onClick={() => setOpen(false)}>
        Courts
      </NavLink>
      <NavLink to="/pricing" className={({ isActive }) => navLinkClass({ isActive }, overlay)} onClick={() => setOpen(false)}>
        Pricing
      </NavLink>
      <NavLink to="/contact" className={({ isActive }) => navLinkClass({ isActive }, overlay)} onClick={() => setOpen(false)}>
        Contact
      </NavLink>
      {user && (
        <NavLink to="/dashboard" className={({ isActive }) => navLinkClass({ isActive }, overlay)} onClick={() => setOpen(false)}>
          My Bookings
        </NavLink>
      )}
      {isStaff && (
        <NavLink
          to="/admin"
          className={clsx(
            'nav-underline text-[13px] font-semibold uppercase tracking-[0.14em] transition-colors',
            overlay ? 'text-amber-200 hover:text-amber-100' : 'text-amber-300/90 hover:text-amber-200',
          )}
          onClick={() => setOpen(false)}
        >
          Admin
        </NavLink>
      )}
    </>
  );

  const bookButton = (
    <Link to="/book" className="btn-primary px-4 py-2.5 text-xs">
      Book a court <span className="cta-arrow">→</span>
    </Link>
  );

  const ghost = clsx('btn-ghost', overlay ? 'text-duskm hover:text-dusk hover:bg-transparent' : '');

  const authRight = user ? (
    <div className="relative hidden items-center gap-2 sm:flex">
      <button
        className={clsx(
          'flex items-center gap-2 rounded-sm border px-3 py-2 text-xs font-semibold transition-colors',
          overlay
            ? 'border-dusk/20 text-dusk hover:bg-dusk/10'
            : 'border-surface-3 text-slate-200 hover:bg-surface-3',
          menuOpen && (overlay ? 'bg-dusk/10' : 'bg-surface-3'),
        )}
        onClick={(e) => { e.stopPropagation(); setMenuOpen((v) => !v); }}
      >
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-court-500/20 text-[10px] font-bold text-court-400">
          {user.firstName?.charAt(0)?.toUpperCase() ?? 'U'}
        </span>
        <span className="hidden md:inline">{user.firstName || 'Account'}</span>
      </button>
      {menuOpen && (
        <div className="absolute top-full right-0 z-50 mt-1 w-48 overflow-hidden rounded-md border border-surface-3 bg-surface-2 shadow-lg">
          <div className="border-b border-surface-3 px-4 py-3">
            <p className="text-sm font-semibold text-white">{user.firstName} {user.lastName}</p>
            <p className="mt-0.5 text-xs text-slate-500 truncate">{user.email}</p>
          </div>
          <Link
            to="/dashboard"
            className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-300 transition-colors hover:bg-surface-3 hover:text-white"
            onClick={() => setMenuOpen(false)}
          >
            My Bookings
          </Link>
          {isStaff && (
            <Link
              to="/admin"
              className="flex items-center gap-2 px-4 py-2.5 text-sm text-amber-300/90 transition-colors hover:bg-surface-3 hover:text-amber-200"
              onClick={() => setMenuOpen(false)}
            >
              Admin panel
            </Link>
          )}
          <button
            className="flex w-full items-center gap-2 border-t border-surface-3 px-4 py-2.5 text-sm text-slate-300 transition-colors hover:bg-surface-3 hover:text-rose-300"
            onClick={async () => { setMenuOpen(false); await signOut(); navigate('/'); }}
          >
            <LogOut size={14} /> Sign out
          </button>
        </div>
      )}
    </div>
  ) : (
    <div className="hidden items-center gap-2 lg:flex">
      <Link to="/login" className={clsx(ghost, 'text-xs')}>
        Sign in
      </Link>
    </div>
  );

  const ghostIcon = clsx(ghost, 'p-2');

  return (
    <div className="flex min-h-screen flex-col">
      <header
        className={clsx(
          'sticky top-0 z-40 transition-all duration-300',
          overlay
            ? 'border-b border-transparent bg-transparent'
            : 'border-b border-surface-3 bg-surface/85 backdrop-blur-md',
        )}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Wordmark overlay={overlay} />
          <nav className="hidden items-center gap-7 md:flex">{links}</nav>
          <div className="flex items-center gap-2">
            {authRight}
            {bookButton}
            <button
              className={ghostIcon}
              onClick={toggle}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              className={clsx('p-2 md:hidden', overlay ? 'text-dusk' : 'text-slate-300')}
              onClick={() => setOpen((v) => !v)}
              aria-label="Menu"
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {open && (
          <div className="border-t border-surface-3 bg-surface-2 px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-4">{links}</nav>
            <div className="mt-4 flex flex-col gap-3">
              <Link to="/book" className="btn-primary w-full justify-center">Book a court <span className="cta-arrow">→</span></Link>
              {user ? (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-3 rounded-md border border-surface-3 px-4 py-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-court-500/20 text-sm font-bold text-court-400">
                      {user.firstName?.charAt(0)?.toUpperCase() ?? 'U'}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">{user.firstName} {user.lastName}</p>
                      <p className="text-xs text-slate-500">{user.email}</p>
                    </div>
                  </div>
                  <Link to="/dashboard" className="btn-outline w-full justify-center">My Bookings</Link>
                  {isStaff && (
                    <Link to="/admin" className="btn-outline w-full justify-center border-amber-800/50 text-amber-300/90 hover:border-amber-600 hover:text-amber-200">
                      Admin panel
                    </Link>
                  )}
                  <button
                    className="flex w-full items-center justify-center gap-2 rounded-sm border border-surface-3 px-4 py-2.5 text-sm text-slate-300 transition-colors hover:border-rose-800/50 hover:text-rose-300"
                    onClick={async () => {
                      setOpen(false);
                      await signOut();
                      navigate('/');
                    }}
                  >
                    <LogOut size={14} /> Sign out
                  </button>
                </div>
              ) : (
                <Link to="/login" className="btn-ghost justify-center">Sign in</Link>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <div key={pathname} className="page-in">
          <Outlet />
        </div>
      </main>

      <footer className="border-t border-surface-3 bg-surface-2/40">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <p className="font-display text-[clamp(3.5rem,10vw,9rem)] font-extrabold uppercase leading-none tracking-tight text-surface-3">
            Apex
          </p>
          <div className="mt-10 grid gap-8 border-t border-surface-3 pt-10 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="meta mb-3">The Club</p>
              <p className="max-w-xs text-sm text-slate-400">
                {venue.tagline ?? 'Four championship courts. Premium turf, glass walls, floodlit nights.'}
              </p>
            </div>
            <div>
              <p className="meta mb-3">Visit</p>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>{venue.address ?? '123 Sports Avenue, Karachi'}</li>
                {venue.phone && <li>Call: {venue.phone}</li>}
                {venue.email && <li>Email: {venue.email}</li>}
                {venue.operatingHours && (
                  <li>Open {venue.operatingHours.openTime}–{venue.operatingHours.closeTime}</li>
                )}
              </ul>
            </div>
            <div>
              <p className="meta mb-3">Explore</p>
              <ul className="space-y-2 text-sm">
                <li><Link to="/courts" className="nav-underline text-slate-300 hover:text-white">Courts</Link></li>
                <li><Link to="/pricing" className="nav-underline text-slate-300 hover:text-white">Pricing</Link></li>
                <li><Link to="/book" className="nav-underline text-slate-300 hover:text-white">Book a court</Link></li>
                <li><Link to="/contact" className="nav-underline text-slate-300 hover:text-white">Contact</Link></li>
                {isStaff && <li><Link to="/admin" className="nav-underline text-amber-300/90 hover:text-amber-200">Admin</Link></li>}
              </ul>
            </div>
            <div>
              <p className="meta mb-3">Legal</p>
              <ul className="space-y-2 text-sm">
                <li><Link to="/terms" className="nav-underline text-slate-300 hover:text-white">Terms of use</Link></li>
                <li><Link to="/privacy" className="nav-underline text-slate-300 hover:text-white">Privacy</Link></li>
              </ul>
              <p className="mt-6 text-xs text-slate-600">
                © {new Date().getFullYear()} {venue.name ?? 'Apex Padel'}. Times in venue local time.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}