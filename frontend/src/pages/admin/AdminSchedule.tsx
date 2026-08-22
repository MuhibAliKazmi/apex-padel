import { useEffect, useState } from 'react';
import { api, fmtMoney, fmtTime24, todayLocal } from '../../lib/api';
import type { Booking, Court } from '../../lib/types';
import { useAuth } from '../../lib/auth';

interface ScheduleData {
  date: string;
  courts: Array<{
    court: Court;
    bookings: Array<Booking & { customerName?: string | null }>;
    blocks: Array<{ id: string; reason: string | null; startsAt: string; endsAt: string }>;
  }>;
}

function dayOf(iso: string) {
  const d = new Date(iso);
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return `${days[d.getDay()]} ${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
}

export function AdminSchedule() {
  const { user } = useAuth();
  const [date, setDate] = useState(todayLocal());
  const [data, setData] = useState<ScheduleData | null>(null);
  const [error, setError] = useState('');
  const [showManual, setShowManual] = useState(false);
  const [showBlock, setShowBlock] = useState(false);
  const [saving, setSaving] = useState(false);
  const [block, setBlock] = useState({
    courtId: '',
    startDate: todayLocal(),
    endDate: todayLocal(),
    startTime: '08:00',
    endTime: '23:00',
    reason: '',
  });
  const [manual, setManual] = useState({
    courtId: '',
    time: '18:00',
    durationMinutes: 60,
    customerEmail: '',
    customerName: '',
    customerPhone: '',
    paymentStatus: 'PAID' as 'PAID' | 'PENDING' | 'PROCESSING',
  });

  function load() {
    api.admin.schedule(date).then(setData).catch((e) => setError(e.message));
  }

  useEffect(load, [date]);

  async function removeBlock(id: string) {
    if (!window.confirm('Remove this maintenance block?')) return;
    setError('');
    try {
      await api.admin.unblock(id);
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function cancelBooking(b: Booking) {
    if (!window.confirm(`Cancel ${b.bookingReference}?`)) return;
    setError('');
    try {
      await api.bookings.cancel(b.id, 'Cancelled by front desk');
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function createBlock() {
    if (!block.courtId) {
      setError('Pick a court.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api.admin.blockCourt({
        courtId: block.courtId,
        startDate: block.startDate,
        endDate: block.endDate,
        startTime: block.startTime,
        endTime: block.endTime,
        reason: block.reason || undefined,
      });
      setShowBlock(false);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function createManual() {
    if (!manual.courtId) {
      setError('Pick a court.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api.admin.createBooking({
        courtId: manual.courtId,
        date,
        time: manual.time,
        durationMinutes: manual.durationMinutes,
        customerEmail: manual.customerEmail || null,
        customerName: manual.customerName || null,
        customerPhone: manual.customerPhone || null,
        paymentStatus: manual.paymentStatus,
      });
      setShowManual(false);
      setManual((m) => ({ ...m, customerName: '', customerEmail: '', customerPhone: '' }));
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <label className="label">Schedule for</label>
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="flex gap-2">
          <button className="btn-outline" onClick={() => { setShowBlock((v) => !v); setShowManual(false); }}>
            Block court
          </button>
          <button className="btn-primary" onClick={() => { setShowManual((v) => !v); setShowBlock(false); }}>
            Manual booking
          </button>
        </div>
      </div>

      {error && <p className="mt-4 rounded-lg border border-rose-800/60 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</p>}

      {showManual && (
        <div className="card mt-5 p-6">
          <p className="label">Walk-in / phone / new customer</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="label">Court</label>
              <select className="input" value={manual.courtId} onChange={(e) => setManual((m) => ({ ...m, courtId: e.target.value }))}>
                <option value="">Select court</option>
                {(data?.courts ?? []).map((c) => (
                  <option key={c.court.id} value={c.court.id}>{c.court.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Start time</label>
              <select className="input" value={manual.time} onChange={(e) => setManual((m) => ({ ...m, time: e.target.value }))}>
                {Array.from({ length: 29 }, (_, i) => `${String(Math.floor(8 + i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`).map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Duration</label>
              <select className="input" value={manual.durationMinutes} onChange={(e) => setManual((m) => ({ ...m, durationMinutes: Number(e.target.value) }))}>
                {[60, 90, 120, 180].map((d) => <option key={d} value={d}>{d} min</option>)}
              </select>
            </div>
            <div>
              <label className="label">Payment</label>
              <select className="input" value={manual.paymentStatus} onChange={(e) => setManual((m) => ({ ...m, paymentStatus: e.target.value as typeof m.paymentStatus }))}>
                <option value="PAID">Paid (cash/onsite)</option>
                <option value="PENDING">Pending</option>
                <option value="PROCESSING">Processing</option>
              </select>
            </div>
            <div>
              <label className="label">Customer name (new)</label>
              <input className="input" placeholder="e.g. Ahmed Khan" value={manual.customerName} onChange={(e) => setManual((m) => ({ ...m, customerName: e.target.value }))} />
            </div>
            <div>
              <label className="label">Email (new)</label>
              <input className="input" type="email" placeholder="ahmed@example.com" value={manual.customerEmail} onChange={(e) => setManual((m) => ({ ...m, customerEmail: e.target.value }))} />
            </div>
            <div>
              <label className="label">Phone (new)</label>
              <input className="input" placeholder="+92 3xx…" value={manual.customerPhone} onChange={(e) => setManual((m) => ({ ...m, customerPhone: e.target.value }))} />
            </div>
            <div className="flex items-end">
              <button className="btn-primary w-full" disabled={saving} onClick={createManual}>
                {saving ? 'Creating…' : 'Create booking'}
              </button>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            If an account with that email exists, the booking attaches to it; otherwise a walk-in customer is created.
          </p>
        </div>
      )}

      {showBlock && (
        <div className="card mt-5 p-6">
          <p className="label">Block court for maintenance</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="label">Court</label>
              <select className="input" value={block.courtId} onChange={(e) => setBlock((b) => ({ ...b, courtId: e.target.value }))}>
                <option value="">Select court</option>
                {(data?.courts ?? []).map((c) => (
                  <option key={c.court.id} value={c.court.id}>{c.court.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Start date</label>
              <input className="input" type="date" value={block.startDate} onChange={(e) => setBlock((b) => ({ ...b, startDate: e.target.value }))} />
            </div>
            <div>
              <label className="label">End date</label>
              <input className="input" type="date" value={block.endDate} onChange={(e) => setBlock((b) => ({ ...b, endDate: e.target.value }))} />
            </div>
            <div>
              <label className="label">Start time</label>
              <input className="input" type="time" value={block.startTime} onChange={(e) => setBlock((b) => ({ ...b, startTime: e.target.value }))} />
            </div>
            <div>
              <label className="label">End time</label>
              <input className="input" type="time" value={block.endTime} onChange={(e) => setBlock((b) => ({ ...b, endTime: e.target.value }))} />
            </div>
            <div>
              <label className="label">Reason (optional)</label>
              <input className="input" placeholder="e.g. Maintenance, Event" value={block.reason} onChange={(e) => setBlock((b) => ({ ...b, reason: e.target.value }))} />
            </div>
            <div className="flex items-end">
              <button className="btn-primary w-full" disabled={saving} onClick={createBlock}>
                {saving ? 'Blocking…' : 'Block court'}
              </button>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Blocks prevent all bookings during the selected hours. Existing bookings in this window are not affected.
          </p>
        </div>
      )}

      {!data && !error && <p className="mt-8 text-slate-400">Loading schedule…</p>}

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        {(data?.courts ?? []).map(({ court, bookings, blocks }) => (
          <div key={court.id} className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 bg-surface-3/50 px-5 py-3">
              <p className="font-display font-bold text-white">
                {court.name}
              </p>
              <span className="chip border border-slate-700 text-slate-300">{court.status === 'AVAILABLE' ? 'Open' : 'Maintenance'}</span>
            </div>
            <div className="divide-y divide-slate-800/70">
              {blocks.map((b) => (
                <div key={b.id} className="flex items-center justify-between bg-rose-500/5 px-5 py-3">
                  <div>
                    <p className="text-sm font-semibold text-rose-300">
                      Blocked {fmtTime24(b.startsAt)} – {fmtTime24(b.endsAt)}
                    </p>
                    <p className="text-xs text-slate-500">{b.reason ?? 'Maintenance'}</p>
                  </div>
                  <button className="btn-ghost px-2 py-1 text-xs" onClick={() => removeBlock(b.id)}>
                    Unblock
                  </button>
                </div>
              ))}
              {bookings.length === 0 && blocks.length === 0 && (
                <p className="px-5 py-8 text-center text-sm text-slate-600">No bookings scheduled.</p>
              )}
              {bookings.map((b) => (
                <div key={b.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div>
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-white">
                      {dayOf(b.startTime)} · {fmtTime24(b.startTime)} – {fmtTime24(b.endTime)}
                      <span className="chip border border-slate-700 text-slate-400">{b.status}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {b.customerName ?? (b.customer ? `${b.customer.firstName} ${b.customer.lastName}` : 'Walk-in')}
                      {' · '}{b.bookingReference} · {fmtMoney(b.totalAmount, b.currency)}
                    </p>
                  </div>
                  {(b.status === 'CONFIRMED' || b.status === 'HELD' || b.status === 'PENDING') && (
                    <button className="btn-ghost px-2 py-1 text-xs text-rose-300" onClick={() => cancelBooking(b)}>
                      Cancel
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {data && (
        <p className="mt-6 text-xs text-slate-600">
          Showing {data.date}. Booking fees are final; manual bookings are audited as created by {user?.firstName ?? 'staff'}.
        </p>
      )}
    </div>
  );
}