import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import type { Court } from '../lib/types';

export function Courts() {
  const [courts, setCourts] = useState<Court[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.courts.list().then(setCourts).catch((e) => setError(e.message));
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <h1 className="page-title">Four courts. One standard.</h1>
      <p className="page-sub mt-2 max-w-2xl">
        Championship-size, premium artificial turf, LED floodlights, club-house view.
        Court status below is live from the club.
      </p>

      {error && <p className="mt-6 text-sm text-rose-400">{error}</p>}
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {courts.map((c) => (
          <article key={c.id} className="card p-6">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold text-white">{c.name}</h2>
                <p className="mt-0.5 text-sm text-slate-500">Court {c.courtNo}</p>
              </div>
              {c.status === 'AVAILABLE' ? (
                <span className="chip border-court-800 bg-court-950/40 text-court-300">Open</span>
              ) : (
                <span className="chip border-rose-900 bg-rose-950/30 text-rose-300">Maintenance</span>
              )}
            </div>

            <p className="mt-4 min-h-10 text-sm text-slate-300">{c.description}</p>

            <div className="mt-4 flex flex-wrap gap-2">
              {c.features.map((f) => (
                <span key={f} className="chip border-surface-3 text-slate-300">
                  {f}
                </span>
              ))}
              {c.priceMultiplier !== 1 && (
                <span className="chip border-amber-800/70 text-amber-300">×{c.priceMultiplier} rate</span>
              )}
            </div>

            <div className="mt-6 flex items-center justify-between gap-3 border-t border-surface-3 pt-4">
              <Link to="/book" className="btn-primary px-4 py-2 text-xs">
                Book {c.name}
              </Link>
            </div>
          </article>
        ))}
      </div>

      {!courts.length && !error && (
        <div className="card mt-10 p-10 text-center text-slate-400">Loading courts…</div>
      )}
    </div>
  );
}