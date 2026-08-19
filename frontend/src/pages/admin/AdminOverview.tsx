import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtMoney } from '../../lib/api';
import type { BookingStatusSummary } from '../../lib/types';

export function AdminOverview() {
  const [data, setData] = useState<BookingStatusSummary | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.admin.overview().then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="text-sm text-rose-400">{error}</p>;
  if (!data) return <p className="text-slate-400">Loading overview…</p>;

  const rows = [
    { label: 'Upcoming bookings', value: String(data.upcoming) },
    { label: 'Sessions today', value: String(data.today) },
    { label: 'Completed all-time', value: String(data.completed) },
    { label: 'Cancelled all-time', value: String(data.cancelled) },
    { label: 'Revenue today', value: fmtMoney(data.revenueToday) },
  ];

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {rows.map((r) => (
          <div key={r.label} className="card p-5">
            <p className="stat-value">{r.value}</p>
            <p className="stat-label mt-0.5">{r.label}</p>
          </div>
        ))}
      </div>

      <div className="card mt-8 p-6">
        <p className="label">Quick actions</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <Link to="/admin/schedule" className="btn-outline">Today's schedule</Link>
          <Link to="/admin/reports" className="btn-outline">Revenue report</Link>
          <Link to="/admin/customers" className="btn-outline">Customers</Link>
        </div>
        <p className="mt-4 text-xs text-slate-500">
          Overview is computed live from bookings and verified payments — no cached numbers.
        </p>
      </div>
    </div>
  );
}