import { useEffect, useState } from 'react';
import { api, fmtMoney } from '../../lib/api';
import type { ReportRow } from '../../lib/types';

function lastNDays(n: number) {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - n + 1);
  const f = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { from: f(from), to: f(to) };
}

function BarChart({ rows, label }: { rows: ReportRow[]; label: string }) {
  if (!rows.length) return <p className="muted">No data in range.</p>;
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <div className="mt-4 flex h-40 items-end gap-2">
      {rows.map((r, i) => (
        <div key={i} className="group flex flex-1 flex-col items-center gap-1">
          <span className="text-[10px] text-slate-500 opacity-0 transition-opacity group-hover:opacity-100">
            {label === 'Revenue' ? fmtMoney(r.value) : r.value}
          </span>
          <div
            className="w-full rounded-t bg-gradient-to-t from-brand-700 to-brand-400 transition-all"
            style={{ height: `${Math.max(4, (r.value / max) * 100)}%` }}
          />
          <span className="text-[10px] text-slate-600">{r.date ?? r.label ?? ''}</span>
        </div>
      ))}
    </div>
  );
}

const DAYS = 14;

export function AdminReports() {
  const [range, setRange] = useState(() => lastNDays(DAYS));
  const [revenue, setRevenue] = useState<ReportRow[] | null>(null);
  const [bookings, setBookings] = useState<ReportRow[] | null>(null);
  const [utilization, setUtilization] = useState<ReportRow[] | null>(null);
  const [popular, setPopular] = useState<ReportRow[] | null>(null);
  const [issues, setIssues] = useState<ReportRow[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setRevenue(null);
    setBookings(null);
    setUtilization(null);
    api.reports.revenue(range.from, range.to).then(setRevenue).catch((e) => setError(e.message));
    api.reports.bookings(range.from, range.to).then(setBookings).catch(() => {});
    api.reports.utilization(range.from, range.to).then(setUtilization).catch(() => {});
    api.reports.popularSlots().then(setPopular).catch(() => {});
    api.reports.paymentIssues().then(setIssues).catch(() => {});
  }, [range]);

  const totalRevenue = (revenue ?? []).reduce((s, r) => s + r.value, 0);
  const totalBookings = (bookings ?? []).reduce((s, r) => s + r.value, 0);

  return (
    <div className="animate-fade-in space-y-6">
      {error && <p className="rounded-lg border border-rose-800/60 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</p>}

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="label">From</label>
          <input className="input" type="date" value={range.from} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} />
        </div>
        <div>
          <label className="label">To</label>
          <input className="input" type="date" value={range.to} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} />
        </div>
        <div className="flex gap-2 pb-0.5">
          {[7, 14, 30].map((n) => (
            <button key={n} className="btn-outline px-3 py-2 text-xs" onClick={() => setRange(lastNDays(n))}>
              Last {n} days
            </button>
          ))}
        </div>
        <div className="ml-auto grid grid-cols-2 gap-6">
          <div className="text-right">
            <p className="label mb-0">Revenue</p>
            <p className="font-display text-2xl font-bold text-white">{fmtMoney(totalRevenue)}</p>
          </div>
          <div className="text-right">
            <p className="label mb-0">Bookings</p>
            <p className="font-display text-2xl font-bold text-white">{totalBookings}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <p className="label">Daily revenue ({range.from} → {range.to})</p>
          {revenue ? <BarChart rows={revenue} label="Revenue" /> : <p className="muted">Loading…</p>}
        </div>
        <div className="card p-6">
          <p className="label">Daily bookings</p>
          {bookings ? <BarChart rows={bookings} label="Bookings" /> : <p className="muted">Loading…</p>}
        </div>
        <div className="card p-6">
          <p className="label">Court utilization % (confirmed minutes ÷ available minutes)</p>
          {utilization ? <BarChart rows={utilization} label="Utilization" /> : <p className="muted">Loading…</p>}
        </div>
        <div className="card p-6">
          <p className="label">Most popular start times (all time)</p>
          {popular && popular.length > 0 ? (
            <div className="mt-4 space-y-3">
              {popular.map((p) => (
                <div key={p.label} className="flex items-center gap-3">
                  <span className="w-16 text-sm font-semibold text-white">{p.label}</span>
                  <div className="h-2.5 flex-1 rounded-full bg-surface-3">
                    <div
                      className="h-full rounded-full bg-brand-500"
                      style={{ width: `${(p.value / (popular[0]?.value ?? 1)) * 100}%` }}
                    />
                  </div>
                  <span className="w-24 text-right text-xs text-slate-400">{p.value} bookings</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">Not enough data yet.</p>
          )}
          {issues && issues.length > 0 && (
            <div className="mt-6 border-t border-slate-800 pt-4">
              <p className="label">Payment issues</p>
              {issues.map((i, idx) => (
                <p key={idx} className="text-xs text-rose-300">{i.label}: {i.value}</p>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}