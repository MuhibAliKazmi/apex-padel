import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import type { Court } from '../lib/types';
import { IMG } from '../lib/images';
import { useReveal } from '../lib/useReveal';

export function Courts() {
  const [courts, setCourts] = useState<Court[]>([]);
  const [error, setError] = useState('');
  const ref = useReveal<HTMLDivElement>();

  useEffect(() => {
    api.courts.list().then(setCourts).catch((e) => setError(e.message));
  }, []);

  return (
    <div ref={ref} className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
      <p className="eyebrow" data-reveal>The Court</p>
      <h1 className="display-hero mt-6 text-white">Four courts.</h1>
      <p className="mt-6 max-w-xl text-lg text-slate-300" data-reveal>
        Championship-size, premium artificial turf, LED floodlights, glass walls, and
        a club-house view. Status below is live from the club.
      </p>

      {error && <p className="mt-6 text-sm text-rose-400">{error}</p>}

      {!courts.length && !error && (
        <div className="mt-14 border border-surface-3 p-14 text-center text-slate-400">
          Loading courts…
        </div>
      )}

      <section className="mt-20 border-t border-surface-3">
        {courts.map((c) => (
          <div
            key={c.id}
            className="grid gap-4 border-b border-surface-3 py-9 lg:grid-cols-[140px_1fr_auto] lg:items-center"
            data-reveal
          >
            <span className="font-display text-5xl font-extrabold text-surface-3 sm:text-6xl">
              {String(c.courtNo).padStart(2, '0')}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-4">
                <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-white">
                  {c.name}
                </h2>
                {c.status === 'AVAILABLE' ? (
                  <span className="chip border-court-800 bg-court-950/40 text-court-400">Open</span>
                ) : (
                  <span className="chip border-rose-900 bg-rose-950/30 text-rose-300">Maintenance</span>
                )}
              </div>
              <p className="mt-2 max-w-2xl text-sm text-slate-400">{c.description}</p>
              <div className="meta mt-4 flex flex-wrap gap-x-6 gap-y-1">
                {c.features.map((f) => (
                  <span key={f}>{f}</span>
                ))}
                {c.priceMultiplier !== 1 && <span>×{c.priceMultiplier} rate</span>}
              </div>
            </div>
            <div className="lg:text-right">
              <Link to="/book" className="btn-outline px-5 py-2.5 text-xs">
                Book {c.name} <span className="cta-arrow">→</span>
              </Link>
            </div>
          </div>
        ))}
      </section>

      {courts.length > 0 && (
        <div className="media-crop relative mt-20 h-[46vh] min-h-[300px]" data-reveal>
          <img src={IMG.courtsLead} alt="Apex Padel court" loading="lazy" />
        </div>
      )}
    </div>
  );
}