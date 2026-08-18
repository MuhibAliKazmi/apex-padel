import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarRange, CreditCard, RotateCcw, XCircle } from 'lucide-react';
import { api, fmtDateTime, fmtMoney, statusColor, statusLabel } from '../lib/api';
import type { Booking } from '../lib/types';
import { useAuth } from '../lib/auth';

function Modal({ open, title, children, onClose }: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div className="card w-full max-w-md p-6 animate-slide-up" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-display font-bold text-white">{title}</h3>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export function Dashboard() {
  const { user } = useAuth();
  const [upcoming, setUpcoming] = useState<Booking[] | null>(null);
  const [past, setPast] = useState<Booking[] | null>(null);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [rescheduleFor, setRescheduleFor] = useState<Booking | null>(null);
  const [reschedule, setReschedule] = useState({ date: '', time: '', durationMinutes: 60 });
  const [payFor, setPayFor] = useState<Booking | null>(null);

  const load = useCallback(() => {
    api.bookings.mine('upcoming').then(setUpcoming).catch((e) => setError(e.message));
    api.bookings.mine('past').then(setPast).catch(() => {});
  }, []);

  useEffect(load, [load]);

  async function cancel(b: Booking) {
    if (!window.confirm(`Cancel ${b.bookingReference}? ${b.status === 'CONFIRMED' ? 'A refund will be issued per club policy.' : ''}`)) return;
    setBusyId(b.id);
    setError('');
    try {
      await api.bookings.cancel(b.id, 'Cancelled by customer');
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId('');
    }
  }

  async function confirmReschedule() {
    if (!rescheduleFor) return;
    setBusyId(rescheduleFor.id);
    setError('');
    try {
      await api.bookings.reschedule(rescheduleFor.id, reschedule);
      setRescheduleFor(null);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId('');
    }
  }

  async function pay(b: Booking) {
    setBusyId(b.id);
    setError('');
    try {
      const session = await api.payments.session(b.id);
      await api.payments.mockConfirm(session.providerPaymentId);
      setPayFor(null);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId('');
    }
  }

  function BookingCard({ b }: { b: Booking }) {
    return (
      <div className="card p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-display font-bold text-white">{b.court?.name ?? 'Court'}</p>
            <p className="muted mt-0.5">{fmtDateTime(b.startTime)} · {b.durationMinutes} min</p>
          </div>
          <span className={`chip border border-slate-700 ${statusColor(b.status)}`}>
            {statusLabel(b.status)}
          </span>
        </div>
        <div className="mt-3 flex items-center justify-between text-sm">
          <span className="font-mono text-xs text-slate-500">{b.bookingReference}</span>
          <span className="font-semibold text-white">{fmtMoney(b.totalAmount, b.currency)}</span>
        </div>
        {b.status === 'HELD' && (
          <div className="mt-3 flex gap-2">
            <button className="btn-primary flex-1 px-3 py-2 text-xs" onClick={() => { setPayFor(b); pay(b); }} disabled={busyId === b.id}>
              <CreditCard size={13} /> {busyId === b.id ? 'Paying…' : 'Pay now'}
            </button>
            <button className="btn-danger px-3 py-2 text-xs" onClick={() => cancel(b)} disabled={busyId === b.id}>
              <XCircle size={13} /> Cancel
            </button>
          </div>
        )}
        {(b.status === 'CONFIRMED' || b.status === 'PENDING' || b.status === 'PROCESSING') && (
          <div className="mt-3 flex gap-2">
            <button className="btn-outline flex-1 px-3 py-2 text-xs" onClick={() => setRescheduleFor(b)}>
              <RotateCcw size={13} /> Reschedule
            </button>
            <button className="btn-ghost px-3 py-2 text-xs text-rose-300 hover:text-rose-200" onClick={() => cancel(b)} disabled={busyId === b.id}>
              <XCircle size={13} /> Cancel
            </button>
          </div>
        )}
        {b.cancellationReason && (
          <p className="mt-3 border-t border-slate-800 pt-2 text-xs text-slate-500">{b.cancellationReason}</p>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 animate-fade-in">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="page-title">My bookings</h1>
          <p className="muted mt-1">
            {user?.firstName} {user?.lastName} · {user?.email}
          </p>
        </div>
        <Link to="/book" className="btn-primary">
          <CalendarRange size={16} /> New booking
        </Link>
      </div>

      {error && (
        <p className="mt-4 rounded-lg border border-rose-800/60 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</p>
      )}

      <h2 className="mt-10 mb-3 flex items-center gap-2 font-display font-bold text-white">
        Upcoming <span className="chip bg-brand-500/15 text-brand-300">{(upcoming ?? []).length}</span>
      </h2>
      {!upcoming && <div className="card p-8 text-center text-sm text-slate-500">Loading…</div>}
      {upcoming && upcoming.length === 0 && (
        <div className="card p-8 text-center">
          <p className="text-slate-400">No upcoming sessions.</p>
          <Link to="/book" className="btn-outline mt-4 px-5">
            Book your first court <ArrowRight size={14} />
          </Link>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {(upcoming ?? []).map((b) => <BookingCard key={b.id} b={b} />)}
      </div>

      <h2 className="mt-12 mb-3 font-display font-bold text-white">Past sessions</h2>
      {past && past.length > 0 && (
        <div className="grid gap-4 opacity-75 sm:grid-cols-2">
          {past.map((b) => <BookingCard key={b.id} b={b} />)}
        </div>
      )}
      {past && past.length === 0 && <p className="muted">Nothing here yet.</p>}

      <Modal open={!!rescheduleFor} title={`Reschedule ${rescheduleFor?.bookingReference ?? ''}`} onClose={() => setRescheduleFor(null)}>
        <div className="space-y-4">
          <div>
            <label className="label">New date</label>
            <input className="input" type="date" min={new Date().toISOString().slice(0, 10)} value={reschedule.date} onChange={(e) => setReschedule((r) => ({ ...r, date: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Time</label>
              <select className="input" value={reschedule.time} onChange={(e) => setReschedule((r) => ({ ...r, time: e.target.value }))}>
                <option value="">—</option>
                {Array.from({ length: 29 }, (_, i) => `${String(Math.floor(8 + i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`).map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Minutes</label>
              <select className="input" value={reschedule.durationMinutes} onChange={(e) => setReschedule((r) => ({ ...r, durationMinutes: Number(e.target.value) }))}>
                {[60, 90, 120, 180].map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>
          <button className="btn-primary w-full" disabled={!reschedule.date || !reschedule.time || busyId === rescheduleFor?.id} onClick={confirmReschedule}>
            {busyId === rescheduleFor?.id ? 'Saving…' : 'Reschedule booking'}
          </button>
        </div>
      </Modal>

      {payFor && (
        <Modal open title={`Pay for ${payFor.bookingReference}`} onClose={() => setPayFor(null)}>
          <p className="muted">A payment session is being created for {fmtMoney(payFor.totalAmount, payFor.currency)}. Hold on.</p>
        </Modal>
      )}
    </div>
  );
}