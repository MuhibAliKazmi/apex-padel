import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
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
    <div className="mx-auto max-w-lg px-4 py-16">
      <p className="eyebrow">{confirmed ? 'Confirmed' : 'Booking received'}</p>
      <h1 className="page-title mt-2">
        {confirmed ? 'Your court is locked in' : 'Status: ' + booking.status.toLowerCase()}
      </h1>
      <p className="mt-2 text-slate-400">
        {confirmed
          ? 'Payment confirmed. See you on court.'
          : 'Payment is being verified — this page refreshes in a moment.'}
      </p>

      <div className="card mt-8 p-6">
        <dl className="divide-y divide-surface-3">
          <div className="flex items-center justify-between py-2.5">
            <dt className="label mb-0">Reference</dt>
            <dd className="mono-ref text-sm font-semibold text-court-300">{booking.bookingReference}</dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="label mb-0">When</dt>
            <dd className="text-sm font-semibold text-white">{fmtDateTime(booking.startTime)}</dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="label mb-0">Duration</dt>
            <dd className="text-sm text-slate-300">{booking.durationMinutes} minutes</dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="label mb-0">Court</dt>
            <dd className="text-sm text-slate-300">{booking.court?.name ?? `Court ${booking.courtId.slice(0, 8)}`}</dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="label mb-0">Paid</dt>
            <dd className="text-sm font-bold text-white">{fmtMoney(booking.totalAmount, booking.currency)}</dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="label mb-0">Status</dt>
            <dd className="chip border-court-900 bg-court-950/30 text-court-300">{booking.status}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link to="/dashboard" className="btn-primary w-full sm:w-auto">Go to my bookings</Link>
        <Link to="/book" className="btn-outline w-full sm:w-auto">Book another</Link>
      </div>
    </div>
  );
}