import { useEffect, useState } from 'react';
import { api, fmtMoney } from '../../lib/api';

function lastNDays(n: number) {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - n + 1);
  const f = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { from: f(from), to: f(to) };
}

function BarChart({ rows, currency }: { rows: Array<{ label: string; value: number }>; currency?: string }) {
  if (!rows.length) return <p className="text-slate-400">No data in range.</p>;
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <div className="mt-4 flex h-40 items-end gap-2">
      {rows.map((r, i) => (
        <div key={i} className="group flex flex-1 flex-col items-center gap-1">
          <span className="text-[10px] text-slate-500 opacity-0 transition-opacity group-hover:opacity-100">
            {currency ? fmtMoney(r.value, currency) : r.value}
          </span>
          <div
            className="w-full rounded-t bg-court-500 transition-all"
            style={{ height: `${Math.max(4, (r.value / max) * 100)}%` }}
          />
          <span className="text-[10px] text-slate-600">{r.label}</span>
        </div>
      ))}
    </div>
  );
}

export function AdminReports() {
  const [range, setRange] = useState(() => lastNDays(14));
  const [revenue, setRevenue] = useState<{ today: number; week: number; month: number; byDay: Array<{ label: string; amount: number }> } | null>(null);
  const [bookings, setBookings] = useState<{ total: number; byStatus: Record<string, number>; today: number } | null>(null);
  const [utilization, setUtilization] = useState<Array<{ courtId: string; courtName: string; bookedMinutes: number; availableMinutes: number; utilizationPercent: number }> | null>(null);
  const [popular, setPopular] = useState<Array<{ hour: string; bookings: number }> | null>(null);
  const [issues, setIssues] = useState<Array<{ id: string; providerPaymentId: string; status: string; amount: number; currency: string; bookingReference: string | null; updatedAt: string }> | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setRevenue(null);
    setBookings(null);
    setUtilization(null);
    api.reports.revenue().then(setRevenue).catch((e) => setError(e.message));
    api.reports.bookings().then(setBookings).catch(() => {});
    api.reports.utilization(range.from, range.to).then(setUtilization).catch(() => {});
    api.reports.popularSlots(30).then(setPopular).catch(() => {});
    api.reports.paymentIssues().then(setIssues).catch(() => {});
  }, [range]);

  const revenueByDay = (revenue?.byDay ?? []).map((r) => ({ label: r.label, value: r.amount }));
  const utilizationRows = (utilization ?? []).map((u) => ({ label: u.courtName, value: u.utilizationPercent }));
  const popularRows = (popular ?? []).map((p) => ({ label: p.hour, value: p.bookings }));

  return (
    <div className="space-y-6">
      {error && <p className="rounded-lg border border-rose-800/60 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</p>}

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="label">Utilization range from</label>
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
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <p className="stat-value">{fmtMoney(revenue?.today ?? 0)}</p>
          <p className="stat-label mt-0.5">Revenue today</p>
        </div>
        <div className="card p-5">
          <p className="stat-value">{fmtMoney(revenue?.week ?? 0)}</p>
          <p className="stat-label mt-0.5">Revenue this week</p>
        </div>
        <div className="card p-5">
          <p className="stat-value">{revenue?.today ? fmtMoney(revenue.month) : '—'}</p>
          <p className="stat-label mt-0.5">Revenue this month</p>
        </div>
        <div className="card p-5">
          <p className="stat-value">{bookings?.today ?? '—'}</p>
          <p className="stat-label mt-0.5">Bookings today</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Daily revenue chart */}
        <div className="card p-6">
          <p className="label">Daily revenue (last 7 days)</p>
          <BarChart rows={revenueByDay} currency="PKR" />
        </div>

        {/* Bookings by status */}
        <div className="card p-6">
          <p className="label">Bookings by status (all time: {bookings?.total ?? '…'})</p>
          {bookings ? (
            <div className="mt-4 space-y-2">
              {Object.entries(bookings.byStatus)
                .filter(([, v]) => v > 0)
                .sort(([, a], [, b]) => b - a)
                .map(([status, count]) => (
                  <div key={status} className="flex items-center gap-3">
                    <span className="w-24 text-xs font-semibold text-white">{status.replace(/_/g, ' ')}</span>
                    <div className="h-2.5 flex-1 rounded-full bg-surface-3">
                      <div
                        className="h-full rounded-full bg-court-500"
                        style={{ width: `${(count / (bookings.total || 1)) * 100}%` }}
                      />
                    </div>
                    <span className="w-12 text-right text-xs text-slate-400">{count}</span>
                  </div>
                ))}
            </div>
          ) : (
            <p className="text-slate-400">Loading…</p>
          )}
        </div>

        {/* Court utilization */}
        <div className="card p-6">
          <p className="label">Court utilization % ({range.from} → {range.to})</p>            <BarChart rows={utilizationRows} />
          {utilization && (
            <div className="mt-3 space-y-1">
              {utilization.map((u) => (
                <p key={u.courtId} className="text-xs text-slate-500">
                  {u.courtName}: {u.bookedMinutes} min booked / {u.availableMinutes} min available
                </p>
              ))}
            </div>
          )}
        </div>

        {/* Popular slots + payment issues */}
        <div className="card p-6">
          <p className="label">Most popular start times (last 30 days)</p>
          {popularRows.length > 0 ? (
            <BarChart rows={popularRows} />
          ) : (
            <p className="text-slate-400">Not enough data yet.</p>
          )}
          {issues && issues.length > 0 && (
            <div className="mt-6 border-t border-surface-3 pt-4">
              <p className="label">Payment issues (last 7 days)</p>
              <div className="mt-2 space-y-2">
                {issues.map((i) => (
                  <div key={i.id} className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">
                      {i.bookingReference ?? 'Unknown'} — {fmtMoney(i.amount, i.currency)}
                    </span>
                    <span className={
                      i.status === 'FAILED' ? 'text-rose-300' : 'text-amber-300'
                    }>
                      {i.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}