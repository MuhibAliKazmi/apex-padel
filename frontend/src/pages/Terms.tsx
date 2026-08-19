import { Link } from 'react-router-dom';

export function Terms() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="page-title">Terms of use</h1>
      <p className="page-sub mt-2">
        Last updated by the club. These terms describe how bookings work on this
        platform; the club may update them at any time.
      </p>

      <div className="mt-10 space-y-8">
        <section>
          <h2 className="font-display text-xl font-semibold text-white">Bookings and holds</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            When you select a slot it is placed on hold for a limited payment window.
            Payment must clear within that window or the hold is released and the slot
            becomes available again. A booking is confirmed only after payment is
            verified, and you'll see the booking reference on the confirmation page.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-semibold text-white">Cancellations and refunds</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Cancellations made at least the configured number of hours before the
            session start are refunded per the club's refund policy. Late
            cancellations and no-shows are refunded at a reduced rate, per the policy
            shown in the club settings. Refunds are issued to the original payment
            method.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-semibold text-white">Court rules</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Sessions run within the club's published operating hours. Maintenance
            closures take precedence over bookings; if the club cancels a session,
            you are entitled to a full refund or a reschedule.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-semibold text-white">Payments</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Payments are processed by the club's payment provider. In this test
            environment, payments are simulated end-to-end and no real money moves.
            The price shown on the slot is the final price for that session — no
            booking fees are added at checkout.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-semibold text-white">Staff bookings</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Club staff can create bookings on your behalf for walk-ins and phone
            bookings. Staff actions are recorded in an audit log and associated with
            the responsible staff member.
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