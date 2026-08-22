import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtMoney } from '../../lib/api';

export function AdminOverview() {
  const [data, setData] = useState<Awaited<ReturnType<typeof api.admin.overview>> | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.admin.overview().then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="text-sm text-rose-400">{error}</p>;
  if (!data) return <p className="text-slate-400">Loading overview…</p>;

  return (
    <div>
      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <div className="card p-5">
          <p className="stat-value">{data.bookingsToday}</p>
          <p className="stat-label mt-0.5">Bookings today</p>
        </div>
        <div className="card p-5">
          <p className="stat-value">{data.confirmedToday}</p>
          <p className="stat-label mt-0.5">Confirmed today</p>
        </div>
        <div className="card p-5">
          <p className="stat-value">{data.heldToday}</p>
          <p className="stat-label mt-0.5">Held today</p>
        </div>
        <div className="card p-5">
          <p className="stat-value">{data.cancelledToday}</p>
          <p className="stat-label mt-0.5">Cancelled today</p>
        </div>
        <div className="card p-5">
          <p className="stat-value">{fmtMoney(data.revenueToday, data.currency)}</p>
          <p className="stat-label mt-0.5">Revenue today</p>
        </div>
      </div>

      {/* Court occupancy */}
      <div className="card mt-6 p-6">
        <p className="label">Court occupancy right now</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {data.occupancy.map((c) => (
            <div key={c.courtId} className="flex items-center justify-between rounded-md border border-surface-3 bg-surface-3/50 px-4 py-3">
              <span className="font-display text-sm font-bold text-white">{c.courtName}</span>
              <span className={
                'chip text-xs ' +
                (c.status === 'FREE'
                  ? 'border-court-800 bg-court-950/40 text-court-400'
                  : c.status === 'BOOKED'
                    ? 'border-amber-800 bg-amber-950/30 text-amber-300'
                    : 'border-rose-900 bg-rose-950/30 text-rose-300')
              }>
                {c.status === 'FREE' ? 'Free' : c.status === 'BOOKED' ? 'Booked' : c.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Upcoming bookings */}
      {data.upcomingBookings.length > 0 && (
        <div className="card mt-6 p-6">
          <p className="label">Upcoming bookings today</p>
          <div className="mt-3 divide-y divide-surface-3">
            {data.upcomingBookings.map((b) => (
              <div key={b.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-semibold text-white">{b.courtName}</p>
                  <p className="text-xs text-slate-500">{b.bookingReference}</p>
                </div>
                <p className="text-sm text-slate-300">{new Date(b.startTime).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick actions */}
      <div className="card mt-6 p-6">
        <p className="label">Quick actions</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <Link to="/admin/schedule" className="btn-outline">Today's schedule</Link>
          <Link to="/admin/reports" className="btn-outline">Revenue report</Link>
          <Link to="/admin/customers" className="btn-outline">Customers</Link>
        </div>
        <p className="mt-4 text-xs text-slate-500">
          Overview is computed live — no cached numbers. Venue: {data.venue.openTime}–{data.venue.closeTime} ({data.venue.timezone})
        </p>
      </div>
    </div>
  );
}