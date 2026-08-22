import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import type { Court } from '../lib/types';
import { useReveal } from '../lib/useReveal';
import courtImg from '../media/padelcourt.jpg';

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

      <section className="mt-20 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {courts.map((c) => (
          <Link
            key={c.id}
            to={`/book?court=${c.courtNo}`}
            className="group relative flex aspect-[3/4] flex-col overflow-hidden rounded-xl border border-surface-3 bg-surface-2 shadow-lg transition duration-300 hover:border-court-600 hover:shadow-court-900/30 hover:shadow-xl"
          >
            {/* Court image — fills the card */}
            <div className="relative flex-1 overflow-hidden">
              <img
                src={courtImg}
                alt={c.name}
                loading="lazy"
                className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-105"
              />
              {/* Dark gradient overlay — always on, deepens on hover */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent transition duration-300 group-hover:from-black/90" />
              {/* Court number — big watermark */}
              <span className="pointer-events-none absolute top-3 left-4 font-display text-6xl font-extrabold text-white/15 transition duration-300 group-hover:text-white/25 sm:text-7xl">
                {String(c.courtNo).padStart(2, '0')}
              </span>
              {/* Status chip */}
              <span className="pointer-events-none absolute top-3 right-3">
                {c.status === 'AVAILABLE' ? (
                  <span className="chip border-court-800 bg-court-950/60 text-court-300 backdrop-blur-sm">Open</span>
                ) : (
                  <span className="chip border-rose-900 bg-rose-950/60 text-rose-300 backdrop-blur-sm">Maintenance</span>
                )}
              </span>
            </div>
            {/* Bottom bar — court name + CTA */}
            <div className="relative flex items-center justify-between px-5 py-4">
              <h2 className="font-display text-base font-bold uppercase tracking-tight text-white sm:text-lg">
                {c.name}
              </h2>
              <span className="text-xs font-medium text-court-400 transition duration-300 group-hover:text-court-300">
                View times <span className="cta-arrow">→</span>
              </span>
            </div>
          </Link>
        ))}
      </section>
    </div>
  );
}