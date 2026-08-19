import { useEffect, useState } from 'react';
import { api, fmtMoney } from '../lib/api';
import type { PriceRule } from '../lib/types';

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

  useEffect(() => {
    api.pricing.overview().then(setData).catch((e) => setError(e.message));
  }, []);

  const baseRule = data?.rules.find((r) => r.type === 'BASE_RATE');
  const mods = (data?.rules ?? []).filter((r) => r.type !== 'BASE_RATE');
  const mult = (type: PriceRule['ruleType'], namePart: string) =>
    mods.find((r) => r.type === type && r.name.toLowerCase().includes(namePart))?.multiplier;

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <h1 className="page-title">Transparent pricing</h1>
      <p className="page-sub mt-2 max-w-2xl">
        One base rate per hour, modified by straightforward rules. The number you
        see on a slot is exactly what you pay — no booking fees, no surprises.
      </p>

      {error && <p className="mt-6 text-sm text-rose-400">{error}</p>}

      {data && (
        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          <div className="card p-8">
            <p className="label">{TYPE_LABEL.BASE_RATE}</p>
            <p className="font-display text-5xl font-black text-white">
              {fmtMoney(baseRule?.multiplier ?? 0, data.currency)}
            </p>
            <p className="text-slate-400 mt-2">per court, per hour. Applies off-peak on weekdays.</p>
          </div>

          {mods.map((r) => (
            <div key={r.type + r.name} className="card p-8">
              <p className="label">{TYPE_LABEL[r.type]}</p>
              <p className="font-display text-3xl font-bold text-white">×{r.multiplier}</p>
              <p className="text-slate-400 mt-2">{r.name.toLowerCase()}</p>
            </div>
          ))}

          <div className="card p-8 sm:col-span-2">
            <p className="label">How it stacks</p>
            <p className="text-sm leading-relaxed text-slate-300">
              Multipliers combine multiplicatively, and only rules that apply to your
              session count.{mult('TIME_OF_DAY', 'evening') && mult('DURATION', 'long') && (
                <> A 120-minute session on a weekday at 18:00 runs through base ×{' '}
                {mods.find((r) => r.type === 'TIME_OF_DAY')?.name.toLowerCase()} (×{mult('TIME_OF_DAY', 'evening')})
                × {mods.find((r) => r.type === 'DURATION')?.name.toLowerCase()} (×{mult('DURATION', 'long')}).</>
              )}
              {mult('DAY_OF_WEEK', 'weekend') && (
                <> The same session on Saturday runs through base × {mods.find((r) => r.type === 'DAY_OF_WEEK')?.name.toLowerCase()} (×{mult('DAY_OF_WEEK', 'weekend')}).</>
              )}
              {' '}Sessions run {data.minBookingMinutes}–{data.maxBookingMinutes} minutes. Official rates
              are set by the club and shown on every booking confirmation.
            </p>
          </div>
        </div>
      )}

      {!data && !error && <div className="card mt-10 p-10 text-center text-slate-400">Loading rates…</div>}
    </div>
  );
}