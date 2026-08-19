import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
  const nextCourtName = nextStart
    ? courts.find((c) => c.id === today?.find((a) => a.slots.some((s) => s.startUtc === nextStart.startUtc))?.court.id)?.name
    : undefined;

  return (
    <div>
      <section className="relative overflow-hidden border-b border-surface-3">
        <div className="court-lines pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-4 pt-20 pb-16 sm:px-6 sm:pt-24">
          <p className="eyebrow">Open {''}08:00 – 23:00 · Karachi</p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold uppercase leading-[1.05] tracking-[0.01em] text-white sm:text-6xl">
            Pick a court. Book a slot.{' '}
            <span className="text-court-400">Show up and play.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-slate-400">
            Four championship courts with live availability, fair pricing, and
            confirmation the moment payment clears. No waiting lists, no surprises.
          </p>
          <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row">
            <Link to="/book" className="btn-primary px-6 py-3 text-base">
              Book a court
            </Link>
            <Link to="/courts" className="btn-outline px-6 py-3 text-base">
              Explore the courts
            </Link>
          </div>
          {user && (
            <p className="mt-5 text-sm text-slate-500">
              Signed in as {user.firstName} {user.lastName} —{' '}
              <Link to="/dashboard" className="text-court-300 underline decoration-court-500/50 underline-offset-4">
                go to your bookings
              </Link>
            </p>
          )}
          {nextStart && nextCourtName && (
            <div className="mt-10 inline-flex max-w-xl items-center gap-3 rounded-md border border-court-800 bg-court-950/20 px-4 py-3 text-sm">
              <span className="h-2 w-2 rounded-full bg-court-400" aria-hidden="true" />
              <span className="text-slate-300">
                Next free slot: <span className="font-semibold text-white">{nextCourtName}</span> at{' '}
                {new Date(nextStart.startUtc).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })} ·{' '}
                {fmtMoney(nextStart.price, nextStart.currency)}
              </span>
            </div>
          )}
          {error && <p className="mt-6 text-sm text-rose-400">{error}</p>}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="page-title">Live availability today</h2>
            <p className="page-sub">60-minute slots, exact price per slot, straight from the club.</p>
          </div>
          <Link to="/book" className="btn-primary">
            Book a slot
          </Link>
        </div>
        {!today && !error && (
          <div className="card mt-6 p-10 text-center text-slate-400">Loading courts…</div>
        )}
        <div className="mt-6 grid gap-4 lg:grid-cols-4">
          {(today ?? []).map((a) => {
            const nextThree = a.slots.slice(0, 3);
            return (
              <article key={a.court.id} className="card px-5 py-5">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-display text-lg font-semibold text-white">{a.court.name}</p>
                  <span className="mono-ref text-slate-500">#{String(a.court.courtNo).padStart(2, '0')}</span>
                </div>
                <p className="mt-0.5 text-sm text-slate-500">{a.court.features.join(' · ')}</p>
                {a.blocked ? (
                  <p className="mt-5 rounded-md border border-rose-900 bg-rose-950/30 px-3 py-2 text-sm font-medium text-rose-300">
                    Closed for maintenance today
                  </p>
                ) : nextThree.length ? (
                  <ul className="mt-5 divide-y divide-surface-3">
                    {nextThree.map((s) => (
                      <li key={s.startUtc} className="flex items-baseline justify-between py-2.5">
                        <span className="text-lg font-semibold tabular-nums text-white">
                          {new Date(s.startUtc).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                        </span>
                        <span className="text-sm text-slate-400">{fmtMoney(s.price, s.currency)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-5 text-sm text-slate-500">Fully booked today</p>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section className="border-t border-surface-3 bg-surface-2/40 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="page-title">How booking works</h2>
          <ol className="mt-8 grid gap-10 sm:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Book your slot',
                body: 'Pick a court and a time. Your slot is held server-side for the payment window — nobody can take it while you pay.',
              },
              {
                step: '02',
                title: 'Pay online',
                body: 'Pay by card at checkout. Payment confirmations are verified server-side before your booking is confirmed.',
              },
              {
                step: '03',
                title: 'Walk in and play',
                body: 'Your booking is confirmed the moment payment clears. Turn up, grab a ball at the desk, and get on court.',
              },
            ].map((f) => (
              <li key={f.step} className="border-l border-surface-3 pl-4">
                <span className="font-display text-2xl font-semibold text-court-400">{f.step}</span>
                <h3 className="mt-2 font-display text-lg font-semibold text-white">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{f.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="card flex flex-col items-start justify-between gap-6 p-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="page-title">Ready when you are</h2>
            <p className="page-sub">Courts available from 08:00 to 23:00, seven days a week.</p>
          </div>
          <Link to="/book" className="btn-primary px-6 py-3 text-base">
            Book a court
          </Link>
        </div>
      </section>
    </div>
  );
}