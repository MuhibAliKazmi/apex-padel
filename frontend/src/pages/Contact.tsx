import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useReveal } from '../lib/useReveal';

export function Contact() {
  const ref = useReveal<HTMLDivElement>();
  const [venue, setVenue] = useState<{
    phone: string;
    email: string;
    address: string;
    operatingHours: { openTime: string; closeTime: string };
  } | null>(null);

  useEffect(() => {
    api.venue.info().then(setVenue).catch(() => setVenue(null));
  }, []);

  const rows = venue
    ? [
        { label: 'Address', value: venue.address },
        { label: 'Phone', value: venue.phone },
        { label: 'Email', value: venue.email },
        { label: 'Hours', value: `${venue.operatingHours.openTime} – ${venue.operatingHours.closeTime}, seven days a week` },
      ]
    : [];

  return (
    <div ref={ref} className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
      <p className="eyebrow" data-reveal>Contact</p>
      <h1 className="display-hero mt-6 text-white">Talk to the club.</h1>
      <p className="mt-6 max-w-xl text-lg text-slate-300" data-reveal>
        Booking a slot is fully online. For private sessions, coaching, corporate
        events or anything else, reach the reception desk directly.
      </p>

      {!venue && !rows.length && (
        <div className="mt-14 border border-surface-3 p-14 text-center text-slate-400">
          Loading club details…
        </div>
      )}

      <div className="mt-20 grid gap-0 border-t border-surface-3 lg:grid-cols-2" data-reveal>
        {rows.map((r, i) => (
          <div
            key={r.label}
            className={
              'border-b border-surface-3 py-9 pr-8 lg:odd:border-r lg:odd:pr-12 ' +
              (i % 4 >= 2 ? 'lg:border-t-0' : '')
            }
          >
            <p className="meta">{r.label}</p>
            <p className="mt-3 font-display text-2xl font-bold uppercase tracking-tight text-white">
              {r.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-20 flex flex-col items-start justify-between gap-8 border-t border-surface-3 pt-12 sm:flex-row sm:items-center" data-reveal>
        <div>
          <p className="font-display text-3xl font-bold uppercase tracking-tight text-white">
            Need a court right now?
          </p>
          <p className="mt-2 text-sm text-slate-400">Real-time availability is one click away.</p>
        </div>
        <Link to="/book" className="btn-primary px-7 py-4">
          Book a court <span className="cta-arrow">→</span>
        </Link>
      </div>
    </div>
  );
}