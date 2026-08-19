import { Link } from 'react-router-dom';

export function Privacy() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="page-title">Privacy</h1>
      <p className="page-sub mt-2">
        What we collect, why, and what we don't do with it.
      </p>

      <div className="mt-10 space-y-8">
        <section>
          <h2 className="font-display text-xl font-semibold text-white">What we collect</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Account details you provide at registration: name, email address, and an
            optional phone number. Booking records including court, date, time, session
            length, and payment status. Payment details are handled by the payment
            provider — card numbers are never stored on our servers.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-semibold text-white">Why we collect it</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            To create and manage your bookings, to confirm sessions and issue refunds,
            and so club staff can assist you at the front desk. Staff actions related
            to your account are recorded for accountability.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-semibold text-white">What we don't do</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            We don't sell personal data, we don't share it with advertisers, and we
            don't use it for anything other than operating the club's booking service.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-semibold text-white">Access and deletion</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            You can see the data we hold about you in your account and booking history.
            To request account deletion, contact the club directly.
          </p>
        </section>
      </div>

      <p className="mt-10 border-t border-surface-3 pt-6 text-sm text-slate-500">
        Questions?{' '}
        <Link to="/contact" className="text-court-300 underline underline-offset-4">Contact the club</Link>.
      </p>
    </div>
  );
}