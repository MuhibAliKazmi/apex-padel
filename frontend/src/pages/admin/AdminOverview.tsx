import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, CircleDollarSign, Layers, TicketX, TrendingUp } from 'lucide-react';
import { api, fmtMoney } from '../../lib/api';
import type { BookingStatusSummary } from '../../lib/types';

export function AdminOverview() {
  const [data, setData] = useState<BookingStatusSummary | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.admin.overview().then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="text-sm text-rose-400">{error}</p>;
  if (!data) return <p className="muted">Loading overview…</p>;

  const cards = [
    { icon: CalendarCheck, label: 'Upcoming bookings', value: String(data.upcoming), tint: 'text-brand-300 bg-brand-500/15' },
    { icon: Layers, label: 'Sessions today', value: String(data.today), tint: 'text-sky-300 bg-sky-500/15' },
    { icon: TrendingUp, label: 'Completed all-time', value: String(data.completed), tint: 'text-emerald-300 bg-emerald-500/15' },
    { icon: TicketX, label: 'Cancelled all-time', value: String(data.cancelled), tint: 'text-rose-300 bg-rose-500/15' },
    { icon: CircleDollarSign, label: 'Revenue today', value: fmtMoney(data.revenueToday), tint: 'text-amber-300 bg-amber-500/15' },
  ];

  return (
    <div className="animate-fade-in">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {cards.map((c) => (
          <div key={c.label} className="card p-5">
            <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${c.tint}`}>
              <c.icon size={17} />
            </span>
            <p className="mt-3 font-display text-2xl font-bold text-white">{c.value}</p>
            <p className="muted mt-0.5">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 card p-6">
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