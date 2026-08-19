import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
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
  }, [pathname]);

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
    <div className="flex items-center gap-2">
      <Link to="/dashboard" className="btn-outline hidden px-3 py-2 text-xs sm:inline-flex">
        {user.firstName}
      </Link>
      <button
        className={clsx(ghost, 'hidden text-xs md:inline-flex')}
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
                <div className="flex gap-2">
                  <Link to="/dashboard" className="btn-outline flex-1 justify-center">{user.firstName}</Link>
                  <button
                    className="btn-ghost"
                    onClick={async () => {
                      setOpen(false);
                      await signOut();
                      navigate('/');
                    }}
                  >
                    Sign out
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