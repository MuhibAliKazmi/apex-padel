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

export function Pricing() {
  const [data, setData] = useState<{ basePerHour: number; currency: string; rules: PriceRule[] } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.pricing.overview().then(setData).catch((e) => setError(e.message));
  }, []);

  const active = (data?.rules ?? []).filter((r) => r.active);

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 animate-fade-in">
      <h1 className="page-title">Transparent pricing</h1>
      <p className="muted mt-2 max-w-2xl">
        One base rate per hour, modified by straightforward rules. The number you
        see on a slot is exactly what you pay — no booking fees, no surprises.
      </p>

      {error && <p className="mt-6 text-sm text-rose-400">{error}</p>}

      {data && (
        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          <div className="card p-8">
            <p className="label">Base rate</p>
            <p className="font-display text-5xl font-black text-white">
              {fmtMoney(data.basePerHour, data.currency)}
            </p>
            <p className="muted mt-2">per court, per hour. Applies off-peak on weekdays.</p>
          </div>

          {active
            .filter((r) => r.ruleType !== 'BASE_RATE')
            .map((r) => (
              <div key={r.id} className="card p-8">
                <p className="label">{TYPE_LABEL[r.ruleType]}</p>
                <p className="font-display text-3xl font-bold text-white">
                  ×{Number(r.multiplier)}
                </p>
                <p className="muted mt-2">
                  {r.ruleType === 'TIME_OF_DAY' && (
                    <>Weekdays {r.startTime}–{r.endTime}</>
                  )}
                  {r.ruleType === 'DAY_OF_WEEK' && (
                    <>Weekends (Sat & Sun), all day</>
                  )}
                  {r.ruleType === 'DURATION' && r.minDurationMinutes === 120 && (
                    <>Sessions of 120 minutes or longer</>
                  )}
                  {r.ruleType === 'COURT_MULTIPLIER' && <>Premium court surcharge</>}
                </p>
              </div>
            ))}

          <div className="card p-8 sm:col-span-2">
            <p className="label">How it stacks</p>
            <p className="text-sm leading-relaxed text-slate-300">
              Multipliers combine multiplicatively. Example: a 120-minute session on
              Saturday at 19:00 runs through base × weekend (×1.15) × long-session
              (×0.95). Official rates are set by the club and shown on every booking
              confirmation.
            </p>
          </div>
        </div>
      )}

      {!data && !error && <div className="card mt-10 p-10 text-center text-slate-400">Loading rates…</div>}
    </div>
  );
}