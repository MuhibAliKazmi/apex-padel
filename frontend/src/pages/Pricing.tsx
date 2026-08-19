import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtMoney } from '../lib/api';
import type { PriceRule } from '../lib/types';
import { useReveal } from '../lib/useReveal';

const TYPE_LABEL: Record<string, string> = {
  BASE_RATE: 'Base rate',
  TIME_OF_DAY: 'Time of day',
  DAY_OF_WEEK: 'Day of week',
  DURATION: 'Duration',
  COURT_MULTIPLIER: 'Court',
};

interface Overview {
  currency: string;
  minBookingMinutes: number;
  maxBookingMinutes: number;
  rules: Array<{ name: string; type: PriceRule['ruleType']; multiplier: number }>;
  hasBaseRate: boolean;
}

export function Pricing() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState('');
  const ref = useReveal<HTMLDivElement>();

  useEffect(() => {
    api.pricing.overview().then(setData).catch((e) => setError(e.message));
  }, []);

  const baseRule = data?.rules.find((r) => r.type === 'BASE_RATE');
  const mods = (data?.rules ?? []).filter((r) => r.type !== 'BASE_RATE');
  const mult = (type: PriceRule['ruleType'], namePart: string) =>
    mods.find((r) => r.type === type && r.name.toLowerCase().includes(namePart))?.multiplier;

  return (
    <div ref={ref} className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
      <p className="eyebrow" data-reveal>Pricing</p>
      <h1 className="display-hero mt-6 text-white">Transparent pricing.</h1>
      <p className="mt-6 max-w-xl text-lg text-slate-300" data-reveal>
        One base rate per hour, modified by straightforward rules. The number you
        see on a slot is exactly what you pay — no booking fees, no surprises.
      </p>

      {error && <p className="mt-6 text-sm text-rose-400">{error}</p>}

      {!data && !error && (
        <div className="mt-14 border border-surface-3 p-14 text-center text-slate-400">
          Loading rates…
        </div>
      )}

      {data && (
        <>
          <div className="mt-20 grid gap-12 border-t border-surface-3 pt-12 lg:grid-cols-[1fr_1.2fr]">
            <div data-reveal>
              <p className="meta">Base rate · per court, per hour</p>
              <p className="mt-4 font-display text-[clamp(4rem,10vw,8rem)] font-extrabold leading-none tracking-tight text-white">
                {fmtMoney(baseRule?.multiplier ?? 0, data.currency)}
              </p>
              <p className="mt-4 max-w-sm text-sm text-slate-400">
                Applies off-peak on weekdays. Sessions run {data.minBookingMinutes}–
                {data.maxBookingMinutes} minutes.
              </p>
            </div>

            <div className="border-t border-surface-3" data-reveal>
              {mods.map((r, i) => (
                <div
                  key={r.type + r.name}
                  className="grid grid-cols-[44px_1fr_auto] items-baseline gap-4 border-b border-surface-3 py-5"
                >
                  <span className="font-display text-xl font-extrabold text-surface-3">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <p className="font-display text-xl font-bold uppercase tracking-tight text-white">
                      {r.name.toLowerCase()}
                    </p>
                    <p className="meta mt-1">{TYPE_LABEL[r.type]}</p>
                  </div>
                  <span className="font-display text-2xl font-extrabold text-court-400">
                    ×{r.multiplier}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-16 grid gap-8 border-t border-surface-3 pt-12 lg:grid-cols-2" data-reveal>
            <p className="max-w-lg text-sm leading-relaxed text-slate-300">
              Multipliers combine multiplicatively, and only rules that apply to your
              session count. A 120-minute session on a weekday at 18:00 runs through
              base × {mult('TIME_OF_DAY', 'evening')}
              {mult('DURATION', 'long') ? ` × ${mods.find((r) => r.type === 'DURATION')?.name.toLowerCase()} (×${mult('DURATION', 'long')})` : ''}.
              The same session on Saturday runs through base ×
              {' '}{mods.find((r) => r.type === 'DAY_OF_WEEK')?.name.toLowerCase()} (×{mult('DAY_OF_WEEK', 'weekend')}).
              Official rates are set by the club and shown on every booking confirmation.
            </p>
            <div className="lg:text-right">
              <Link to="/book" className="btn-primary px-6 py-3">
                Book a court <span className="cta-arrow">→</span>
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}