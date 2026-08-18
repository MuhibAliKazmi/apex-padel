import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, MapPin, Sparkles, Wifi } from 'lucide-react';
import { api } from '../lib/api';
import type { Court } from '../lib/types';

export function Courts() {
  const [courts, setCourts] = useState<Court[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.courts.list().then(setCourts).catch((e) => setError(e.message));
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 animate-fade-in">
      <h1 className="page-title">Four courts. One standard.</h1>
      <p className="muted mt-2 max-w-2xl">
        Every court is championship-size with premium artificial turf, LED floodlights
        and a club-house view. Status below is live from the club.
      </p>

      {error && <p className="mt-6 text-sm text-rose-400">{error}</p>}
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {courts.map((c) => (
          <article
            key={c.id}
            className="card p-6 transition-colors hover:border-brand-700"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">{c.name}</h2>
                <p className="muted mt-0.5">Court {c.courtNo}</p>
              </div>
              {c.status === 'AVAILABLE' ? (
                <span className="chip bg-emerald-500/15 text-emerald-300">Open</span>
              ) : (
                <span className="chip bg-rose-500/15 text-rose-300">Maintenance</span>
              )}
            </div>

            <p className="mt-4 min-h-10 text-sm text-slate-300">{c.description}</p>

            <div className="mt-4 flex flex-wrap gap-2">
              {c.features.map((f) => (
                <span key={f} className="chip border border-slate-700 text-slate-300">
                  {f === 'Wifi' || f === 'Indoor' ? (
                    f === 'Wifi' ? <Wifi size={12} className="mr-1" /> : <Sparkles size={12} className="mr-1" />
                  ) : null}
                  {f}
                </span>
              ))}
              {c.priceMultiplier !== 1 && (
                <span className="chip border border-amber-700/60 text-amber-300">
                  ×{c.priceMultiplier}
                </span>
              )}
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-4">
              <p className="muted flex items-center gap-1">
                <MapPin size={13} /> Main Hall, Apex Club
              </p>
              <Link to="/book" className="btn-primary px-4 py-2 text-xs">
                <CalendarCheck size={14} /> Book {c.name}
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