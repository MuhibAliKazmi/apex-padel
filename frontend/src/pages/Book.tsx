import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { addDays, api, ApiError, fmtMoney, todayLocal } from '../lib/api';
import type { AvailabilitySlot, Booking, CourtAvailability } from '../lib/types';
import { useAuth } from '../lib/auth';

const DURATIONS = [60, 90, 120, 180];

function fmt12(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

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
  const [searchParams] = useSearchParams();
  const courtNo = searchParams.get('court');
  const courtRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  useEffect(() => {
    setError('');
    setSelected(null);
    setHeld(null);
    let active = true;
    api.availability
      .get(date, duration)
      .then((a) => {
        if (active) {
          setAvailability(a);
          if (courtNo) {
            const match = a.find((ca) => ca.court.courtNo === Number(courtNo));
            if (match) {
              setTimeout(() => courtRefs.current.get(match.court.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
            }
          }
        }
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
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="page-title">Book a court</h1>
      <p className="page-sub mt-1">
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
        <p className="text-sm text-slate-500 sm:pb-2.5">
          {totalSlots} free {totalSlots === 1 ? 'slot' : 'slots'} on {date} for {duration} min
        </p>
      </div>

      {error && (
        <div className="alert-danger mt-4">{error}</div>
      )}

      {held && heldCourt && (() => {
        const slot = heldCourt.slots.find((s) => s.startTime === held.startTime.slice(11, 16))
          ?? heldCourt.slots.find((s) => s.startUtc === held.startTime);
        const price = fmtMoney(slot?.price ?? held.totalAmount, held.currency);
        const holdUntil = held.holdExpiresAt
          ? new Date(held.holdExpiresAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
          : null;
        return (
          <div className="card mt-6 border-court-800 bg-court-950/20 p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-display text-xl font-semibold text-white">
                  {heldCourt.court.name} at{' '}
                  {new Date(slot?.startUtc ?? held.startTime).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                </p>
                <p className="mt-1 text-sm text-slate-400">
                  Reference <span className="mono-ref text-slate-300">{held.bookingReference}</span> · {price}
                  {holdUntil && <span> · held until {holdUntil}</span>}
                </p>
              </div>
              <button className="btn-primary px-6" onClick={pay} disabled={paying}>
                {paying && <Loader2 size={16} className="animate-spin" />}
                {paying ? 'Processing…' : `Pay ${price}`}
              </button>
            </div>
            <p className="mt-4 border-t border-surface-3 pt-3 text-xs text-slate-500">
              Test environment: payment is simulated via the mock provider and released on a verified webhook.
            </p>
          </div>
        );
      })()}

      {!availability && !error && (
        <div className="card mt-8 p-12 text-center text-slate-400">Loading availability…</div>
      )}

      {availability && (
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {availability.map((a) => (
            <div
              key={a.court.id}
              ref={(el) => { if (el) courtRefs.current.set(a.court.id, el); }}
              className="card overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-surface-3 px-5 py-3.5">
                <p className="font-display font-semibold text-white">{a.court.name}</p>
                {a.blocked ? (
                  <span className="chip border-rose-900 bg-rose-950/30 text-rose-300">Maintenance</span>
                ) : (
                  <span className="chip border-court-900 bg-court-950/30 text-court-300">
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
                        data-selected={isSelected}
                        className={
                          'slot-tile rounded-sm border px-2 py-2 text-center ' +
                          (isSelected
                            ? 'border-court-400 bg-court-500/20'
                            : 'border-surface-3 bg-surface-3 hover:border-court-800')
                        }
                        onClick={() => hold(a.court.id, s)}
                        disabled={busy}
                      >
                        <p className="text-xs font-semibold text-white">
                          {fmt12(s.startTime.slice(0, 5))}
                        </p>
                        <p className={`mt-0.5 text-[11px] ${isSelected ? 'text-court-200' : 'text-slate-500'}`}>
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

      <p className="mt-8 text-xs text-slate-600">
        Slots are offered in venue local time (PKT). Booked as {user?.firstName ?? 'you'}, {user?.email ?? ''}.
      </p>
    </div>
  );
}