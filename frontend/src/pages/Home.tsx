import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, Clock, Zap } from 'lucide-react';
import { api, fmtMoney, todayLocal } from '../lib/api';
import type { AvailabilitySlot, Court, CourtAvailability } from '../lib/types';
import { useAuth } from '../lib/auth';

export function Home() {
  const { user } = useAuth();
  const [today, setToday] = useState<CourtAvailability[] | null>(null);
  const [courts, setCourts] = useState<Court[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.availability.get(todayLocal(), 60), api.courts.list()])
      .then(([avail, courtList]) => {
        setToday(avail);
        setCourts(courtList);
      })
      .catch((e) => setError(e.message));
  }, []);

  const firstSlot = (c: CourtAvailability): AvailabilitySlot | undefined => c.slots[0];
  const openCourts = (today ?? []).filter((c) => !c.blocked);
  const nextStart = openCourts.length
    ? openCourts.map(firstSlot).filter(Boolean).sort((a, b) => a!.startUtc.localeCompare(b!.startUtc))[0]
    : undefined;

  return (
    <div className="animate-fade-in">
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(6,182,212,0.18),transparent_55%)] pointer-events-none" />
        <div className="mx-auto max-w-6xl px-4 pt-20 pb-16 text-center sm:px-6 sm:pt-28">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-slate-800 bg-surface-2 px-4 py-1.5 text-xs font-semibold tracking-wide text-brand-300 uppercase">
            <Clock size={13} /> Open 08:00 – 23:00 · Karachi
          </p>
          <h1 className="mx-auto max-w-3xl font-display text-4xl font-bold tracking-tight text-white sm:text-6xl">
            The court is yours in <span className="text-gradient">60 seconds</span>.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-slate-400 sm:text-lg">
            Apex Padel — four championship courts with keyed holds, fair pricing,
            and instant confirmation. Real-time availability, straight from the club.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to="/book" className="btn-primary px-6 py-3 text-base">
              <CalendarCheck size={18} /> Book a court
            </Link>
            <Link to="/courts" className="btn-outline px-6 py-3 text-base">
              Explore the courts
            </Link>
          </div>
          {user && (
            <p className="mt-4 text-sm text-slate-500">
              Signed in as {user.firstName} {user.lastName} —{' '}
              <Link to="/dashboard" className="text-brand-300 underline decoration-brand-500/50">
                go to your bookings
              </Link>
            </p>
          )}
          {nextStart && (
            <div className="mx-auto mt-10 flex max-w-md items-center justify-center gap-2 rounded-xl border border-slate-800 bg-surface-2/60 px-4 py-3 text-sm">
              <Zap size={15} className="text-amber-400" />
              <span className="text-slate-300">
                Next free slot on {courts.find((c) => c.id === (today ?? []).find((a) => a.slots.some((s) => s.startUtc === nextStart.startUtc))?.court.id)?.name ?? 'a court'} —{' '}
                {new Date(nextStart.startUtc).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })} · {fmtMoney(nextStart.price)}
              </span>
            </div>
          )}
          {error && <p className="mt-6 text-sm text-rose-400">{error}</p>}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="page-title">Live availability today</h2>
            <p className="muted mt-1">60-minute slots; prices are the final court rate including multipliers.</p>
          </div>
          <Link to="/book" className="btn-ghost">
            Book <ArrowRight size={15} />
          </Link>
        </div>
        {!today && !error && (
          <div className="card p-10 text-center text-slate-400">Loading courts…</div>
        )}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(today ?? []).map((a) => {
            const slot = firstSlot(a);
            return (
              <article key={a.court.id} className="card p-5 transition-colors hover:border-brand-700">
                <p className="font-display text-lg font-bold text-white">{a.court.name}</p>
                <p className="muted mt-0.5">Court {a.court.courtNo} · {a.court.features.join(' · ')}</p>
                {a.blocked ? (
                  <p className="mt-6 inline-flex items-center gap-2 rounded-lg bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-300">
                    Closed for maintenance
                  </p>
                ) : slot ? (
                  <div className="mt-5">
                    <p className="text-3xl font-bold text-white">
                      {new Date(slot.startUtc).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                    </p>
                    <p className="muted">next free · {fmtMoney(slot.price, slot.currency)}</p>
                  </div>
                ) : (
                  <p className="mt-6 text-sm text-slate-500">Fully booked today</p>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section className="border-t border-slate-800/80 bg-surface-2/40 py-16">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:grid-cols-3 sm:px-6">
          {[
            { icon: Zap, title: 'Keyed holds', body: 'Your slot is reserved server-side the moment you book. Pay quickly to keep it — never pay for a court you didn\'t get.' },
            { icon: CalendarCheck, title: 'Instant confirmation', body: 'Verified payment webhooks flip your hold to confirmed within seconds. No email games, no phantom bookings.' },
            { icon: Clock, title: 'Full-day calendar', body: 'See every court, every slot, from 08:00 to 23:00 with the exact price — peak, weekend and long-session rates applied automatically.' },
          ].map((f) => (
            <div key={f.title} className="flex gap-4">
              <span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/15 text-brand-300">
                <f.icon size={19} />
              </span>
              <div>
                <h3 className="font-display font-bold text-white">{f.title}</h3>
                <p className="mt-1 text-sm text-slate-400">{f.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}