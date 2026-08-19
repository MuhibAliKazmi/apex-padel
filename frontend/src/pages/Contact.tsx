import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';

export function Contact() {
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
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <h1 className="page-title">Talk to the club</h1>
      <p className="page-sub mt-2 max-w-2xl">
        Booking a slot is fully online. For private sessions, coaching, corporate
        events or anything else, reach the reception desk directly.
      </p>

      <dl className="mt-10 grid gap-4 sm:grid-cols-2">
        {rows.map((r) => (
          <div key={r.label} className="card p-6">
            <dt className="label">{r.label}</dt>
            <dd className="text-sm text-slate-200">{r.value}</dd>
          </div>
        ))}
      </dl>

      {!venue && (
        <div className="card mt-10 p-10 text-center text-slate-400">Loading club details…</div>
      )}

      <div className="card mt-8 flex flex-col items-start justify-between gap-4 p-8 sm:flex-row sm:items-center">
        <div>
          <p className="font-display text-xl font-semibold text-white">Need a court right now?</p>
          <p className="mt-1 text-sm text-slate-400">Real-time availability is one click away.</p>
        </div>
        <Link to="/book" className="btn-primary px-6">
          Book a court
        </Link>
      </div>
    </div>
  );
}