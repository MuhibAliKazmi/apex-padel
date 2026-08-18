import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, PartyPopper } from 'lucide-react';
import { api, fmtDateTime, fmtMoney } from '../lib/api';
import type { Booking } from '../lib/types';

export function BookingConfirmation() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!bookingId) return;
    api.bookings.get(bookingId).then(setBooking).catch((e) => setError(e.message));
  }, [bookingId]);

  useEffect(() => {
    if (booking && booking.status === 'CONFIRMED') {
      const t = setTimeout(() => navigate('/dashboard'), 6000);
      return () => clearTimeout(t);
    }
  }, [booking, navigate]);

  if (error) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-rose-400">{error}</p>
        <Link to="/book" className="btn-outline mt-6">Back to booking</Link>
      </div>
    );
  }

  if (!booking) {
    return <div className="py-24 text-center text-slate-400">Loading confirmation…</div>;
  }

  const confirmed = booking.status === 'CONFIRMED';

  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center animate-slide-up">
      {confirmed ? (
        <CheckCircle2 size={56} className="mx-auto text-emerald-400" />
      ) : (
        <PartyPopper size={56} className="mx-auto text-amber-400" />
      )}
      <h1 className="page-title mt-4">
        {confirmed ? 'Your court is locked in' : 'Booking received'}
      </h1>
      <p className="muted mt-2">
        {confirmed
          ? 'Payment confirmed. See you on court!'
          : `Status is ${booking.status.toLowerCase()} — refreshing in a moment.`}
      </p>

      <div className="card mt-8 space-y-4 p-6 text-left">
        <div className="flex items-center justify-between">
          <span className="label mb-0">Reference</span>
          <span className="font-mono text-sm font-bold text-brand-300">{booking.bookingReference}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="label mb-0">When</span>
          <span className="text-sm font-semibold text-white">{fmtDateTime(booking.startTime)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="label mb-0">Duration</span>
          <span className="text-sm text-slate-300">{booking.durationMinutes} minutes</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="label mb-0">Court</span>
          <span className="text-sm text-slate-300">{booking.court?.name ?? `Court ${booking.courtId.slice(0, 8)}`}</span>
        </div>
        <div className="flex items-center justify-between border-t border-slate-800 pt-4">
          <span className="label mb-0">Paid</span>
          <span className="text-sm font-bold text-white">{fmtMoney(booking.totalAmount, booking.currency)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="label mb-0">Status</span>
          <span className="chip bg-emerald-500/15 text-emerald-300">{booking.status}</span>
        </div>
      </div>

      <div className="mt-8 flex items-center justify-center gap-3">
        <Link to="/dashboard" className="btn-primary">Go to my bookings</Link>
        <Link to="/book" className="btn-outline">Book another</Link>
      </div>
    </div>
  );
}