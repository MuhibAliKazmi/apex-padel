import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Check, Clock, CreditCard, Loader2 } from 'lucide-react';
import { addDays, api, ApiError, fmtMoney, todayLocal } from '../lib/api';
import type { AvailabilitySlot, Booking, CourtAvailability } from '../lib/types';
import { useAuth } from '../lib/auth';

const DURATIONS = [60, 90, 120, 180];

function newIdempotencyKey() {
  return `w_${crypto.randomUUID()}`;
}

export function Book() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [date, setDate] = useState(todayLocal());
  const [duration, setDuration] = useState(60);
  const [availability, setAvailability] = useState<CourtAvailability[] | null>(null);
  const [selected, setSelected] = useState<{ courtId: string; slot: AvailabilitySlot } | null>(null);
  const [held, setHeld] = useState<Booking | null>(null);
  const [paying, setPaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const idempotencyKey = useMemo(() => newIdempotencyKey(), []);

  useEffect(() => {
    setError('');
    setSelected(null);
    setHeld(null);
    let active = true;
    api.availability
      .get(date, duration)
      .then((a) => {
        if (active) setAvailability(a);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [date, duration]);

  const totalSlots = useMemo(
    () => (availability ?? []).reduce((n, a) => n + a.slots.length, 0),
    [availability],
  );

  async function hold(courtId: string, slot: AvailabilitySlot) {
    setError('');
    setBusy(true);
    try {
      const res = await api.bookings.create(
        { courtId, date, time: slot.startTime, durationMinutes: duration },
        idempotencyKey,
      );
      setSelected({ courtId, slot });
      setHeld(res.booking);
    } catch (err) {
      setError((err as Error).message);
      api.availability.get(date, duration).then(setAvailability).catch(() => {});
    } finally {
      setBusy(false);
    }
  }

  async function pay() {
    if (!held) return;
    setError('');
    setPaying(true);
    try {
      const session = await api.payments.session(held.id);
      await api.payments.mockConfirm(session.providerPaymentId);
      navigate(`/book/${held.id}/confirmation`);
    } catch (err) {
      setError((err as ApiError).message ?? 'Payment failed. Your hold may have expired — try again.');
      const refreshed = await api.availability.get(date, duration).catch(() => null);
      if (refreshed) setAvailability(refreshed);
      setHeld(null);
      setSelected(null);
    } finally {
      setPaying(false);
    }
  }

  const heldCourt = held
    ? (availability ?? []).find((a) => a.court.id === held!.courtId)
    : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 animate-fade-in">
      <h1 className="page-title">Book a court</h1>
      <p className="muted mt-1">
        Pick a date and duration — the grid below is live from the club. Your slot is
        held the moment you click.
      </p>

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-end">
        <div>
          <label className="label" htmlFor="date">Date</label>
          <input
            id="date"
            className="input sm:w-44"
            type="date"
            min={todayLocal()}
            max={addDays(todayLocal(), 60)}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="duration">Session length</label>
          <select
            id="duration"
            className="input sm:w-44"
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
          >
            {DURATIONS.map((d) => (
              <option key={d} value={d}>{d} minutes</option>
            ))}
          </select>
        </div>
        <p className="muted sm:pb-2.5">
          {totalSlots} free {totalSlots === 1 ? 'slot' : 'slots'} on {date} for {duration} min
        </p>
      </div>

      {error && (
        <p className="mt-4 flex items-center gap-2 rounded-lg border border-rose-800/60 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          <AlertCircle size={16} /> {error}
        </p>
      )}

      {held && heldCourt && (() => {
        const slot = heldCourt.slots.find((s) => s.startTime === held.startTime.slice(11, 16))
          ?? heldCourt.slots.find((s) => s.startUtc === held.startTime);
        return (
          <div className="mt-6 card border-brand-700/60 bg-brand-950/30 p-6 animate-slide-up">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500/20 text-brand-300">
                  <Check size={22} />
                </span>
                <div>
                  <p className="font-display font-bold text-white">
                    {heldCourt.court.name} · {new Date(slot?.startUtc ?? held.startTime).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                  </p>
                  <p className="muted">
                    Reference {held.bookingReference} · {fmtMoney(slot?.price ?? held.totalAmount, held.currency)} · held for {held.holdExpiresAt ? new Date(held.holdExpiresAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : 'a limited time'}
                  </p>
                </div>
              </div>
              <button className="btn-primary px-6" onClick={pay} disabled={paying}>
                {paying ? <Loader2 size={16} className="animate-spin" /> : <CreditCard size={16} />}
                {paying ? 'Processing…' : `Pay ${fmtMoney(slot?.price ?? held.totalAmount, held.currency)}`}
              </button>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Test environment: payment is simulated via the mock provider and released on a verified webhook.
            </p>
          </div>
        );
      })()}

      {!availability && !error && (
        <div className="mt-8 card p-12 text-center text-slate-400">Loading availability…</div>
      )}

      {availability && (
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {availability.map((a) => (
            <div key={a.court.id} className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
                <p className="font-display font-bold text-white">{a.court.name}</p>
                {a.blocked ? (
                  <span className="chip bg-rose-500/15 text-rose-300">Maintenance</span>
                ) : (
                  <span className="chip bg-emerald-500/15 text-emerald-300">
                    {a.slots.length} open
                  </span>
                )}
              </div>
              {a.blocked ? (
                <div className="px-5 py-10 text-center text-sm text-slate-500">
                  {a.court.status === 'MAINTENANCE'
                    ? 'This court is closed for maintenance. Try another court or date.'
                    : 'Unavailable on this date.'}
                </div>
              ) : a.slots.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-slate-500">Fully booked — try a different date.</div>
              ) : (
                <div className="grid grid-cols-3 gap-2 p-4 sm:grid-cols-4">
                  {a.slots.map((s) => {
                    const isSelected =
                      selected?.courtId === a.court.id &&
                      (selected.slot.startUtc === s.startUtc || selected.slot.startTime === s.startTime);
                    return (
                      <button
                        key={s.startUtc}
                        className={
                          isSelected
                            ? 'rounded-lg border border-brand-400 bg-brand-500/20 px-2 py-2 text-center transition-colors'
                            : 'rounded-lg border border-slate-800 bg-surface-3 px-2 py-2 text-center transition-colors hover:border-brand-700'
                        }
                        onClick={() => hold(a.court.id, s)}
                        disabled={busy}
                      >
                        <p className="text-xs font-semibold text-white">
                          {s.startTime.slice(0, 5)}
                        </p>
                        <p className={`mt-0.5 text-[11px] ${isSelected ? 'text-brand-200' : 'text-slate-500'}`}>
                          {fmtMoney(s.price, s.currency)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <p className="mt-8 flex items-center gap-2 text-xs text-slate-600">
        <Clock size={13} />
        Slots are offered in venue local time (PKT). Booked as {user?.firstName ?? 'you'}, {user?.email ?? ''}.
      </p>
    </div>
  );
}