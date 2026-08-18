import { Injectable } from '@nestjs/common';
import { Booking } from '../database/models/booking.model';
import { Court } from '../database/models/court.model';
import { User } from '../database/models/user.model';

export interface BookingContext {
  booking: Booking;
  court: Court;
  customer: User | null;
  venue: { name: string; address: string };
}

/** Renders minimal, human, transactional emails — no marketing copy. */
@Injectable()
export class EmailTemplates {
  private layout(title: string, bodyHtml: string): string {
    return `
      <!DOCTYPE html>
      <html lang="en">
      <body style="margin:0;padding:0;background:#f4f4f2;font-family:Helvetica,Arial,sans-serif;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f2;padding:24px 0;">
          <tr><td align="center">
            <table role="presentation" width="520" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;">
              <tr><td style="background:#0c2340;padding:20px 28px;">
                <span style="color:#ffffff;font-size:18px;font-weight:700;letter-spacing:1px;">APEX PADEL</span>
              </td></tr>
              <tr><td style="padding:28px;">
                <h1 style="font-size:18px;color:#111827;margin:0 0 12px;">${title}</h1>
                <div style="font-size:14px;line-height:1.6;color:#374151;">${bodyHtml}</div>
              </td></tr>
              <tr><td style="padding:16px 28px;border-top:1px solid #e5e7eb;color:#6b7280;font-size:12px;">
                Apex Padel — you are receiving this because of an activity on your account.
              </td></tr>
            </table>
          </td></tr>
        </table>
      </body>
      </html>
    `;
  }

  verification(token: string, url: string): { subject: string; html: string } {
    const href = `${url}/verify-email?token=${token}`;
    const html = this.layout(
      'Verify your email',
      `<p>Confirm your email to finish setting up your Apex Padel account.</p>
       <p style="margin:24px 0;"><a href="${href}" style="background:#0c2340;color:#ffffff;padding:12px 22px;border-radius:6px;text-decoration:none;font-weight:600;display:inline-block;">Verify email</a></p>
       <p>This link expires in 24 hours. If you did not create this account, you can ignore this email.</p>`,
    );
    return { subject: 'Verify your Apex Padel account', html };
  }

  passwordReset(token: string, url: string): { subject: string; html: string } {
    const href = `${url}/reset-password?token=${token}`;
    const html = this.layout(
      'Reset your password',
      `<p>Use the link below to choose a new password for your Apex Padel account.</p>
       <p style="margin:24px 0;"><a href="${href}" style="background:#0c2340;color:#ffffff;padding:12px 22px;border-radius:6px;text-decoration:none;font-weight:600;display:inline-block;">Reset password</a></p>
       <p>This link expires in 2 hours. If you did not request this, you can safely ignore this email.</p>`,
    );
    return { subject: 'Reset your Apex Padel password', html };
  }

  bookingConfirmed(ctx: BookingContext, priceLabel: string): { subject: string; html: string } {
    const when = this.when(ctx);
    const html = this.layout(
      `Booking confirmed — ${ctx.booking.bookingReference}`,
      `<p>Your court is booked. Here is the summary:</p>
       <table role="presentation" width="100%" cellpadding="6" cellspacing="0" style="border:1px solid #e5e7eb;border-radius:6px;margin:16px 0;font-size:14px;">
         <tr><td style="color:#6b7280;width:120px;">Court</td><td><strong>${ctx.court.name}</strong></td></tr>
         <tr><td style="color:#6b7280;">When</td><td><strong>${when}</strong></td></tr>
         <tr><td style="color:#6b7280;">Duration</td><td><strong>${ctx.booking.durationMinutes} minutes</strong></td></tr>
         <tr><td style="color:#6b7280;">Total</td><td><strong>${priceLabel}</strong></td></tr>
       </table>
       <p>Reference <strong>${ctx.booking.bookingReference}</strong> — show this at reception.</p>
       <p>${ctx.venue.name} · ${ctx.venue.address}</p>`,
    );
    return { subject: `Your Apex Padel booking is confirmed (${ctx.booking.bookingReference})`, html };
  }

  paymentReceipt(ctx: BookingContext, priceLabel: string): { subject: string; html: string } {
    const html = this.layout(
      `Payment receipt — ${ctx.booking.bookingReference}`,
      `<p>Payment of <strong>${priceLabel}</strong> was received for your booking.</p>
       <p>Court <strong>${ctx.court.name}</strong> · ${this.when(ctx)}</p>
       <p>Reference: ${ctx.booking.bookingReference}</p>`,
    );
    return { subject: `Apex Padel payment receipt (${ctx.booking.bookingReference})`, html };
  }

  bookingCancelled(ctx: BookingContext, refundLabel: string | null): { subject: string; html: string } {
    const html = this.layout(
      `Booking cancelled — ${ctx.booking.bookingReference}`,
      `<p>Your booking for ${ctx.court.name} on ${this.when(ctx)} has been cancelled.</p>
       ${refundLabel ? `<p><strong>${refundLabel}</strong> will be returned to your original payment method.</p>` : '<p>No refund applies to this booking.</p>'}`,
    );
    return { subject: `Apex Padel booking cancelled (${ctx.booking.bookingReference})`, html };
  }

  bookingRescheduled(ctx: BookingContext, priceLabel: string): { subject: string; html: string } {
    const html = this.layout(
      `Booking rescheduled — ${ctx.booking.bookingReference}`,
      `<p>Your booking has been moved. New details:</p>
       <p><strong>${ctx.court.name}</strong> · ${this.when(ctx)}</p>
       <p>Total: ${priceLabel}</p>`,
    );
    return { subject: `Apex Padel booking rescheduled (${ctx.booking.bookingReference})`, html };
  }

  bookingReminder(ctx: BookingContext): { subject: string; html: string } {
    const html = this.layout(
      `Reminder: your court is booked soon`,
      `<p>You have a booking at <strong>${ctx.court.name}</strong> today at ${this.when(ctx)}.</p>
       <p>Arrive a few minutes early to warm up. Reference: ${ctx.booking.bookingReference}</p>`,
    );
    return { subject: `Apex Padel — court booked at ${this.whenTime(ctx)}`, html };
  }

  holdExpired(booking: Booking, court: Court, venueName: string): { subject: string; html: string } {
    const html = this.layout(
      'Your booking hold expired',
      `<p>You had ${court.name} on hold, but the hold expired before payment was completed. The slot is now available for others.</p>
       <p>${venueName} — you can book again at any time.</p>`,
    );
    return { subject: `Apex Padel — booking hold expired (${booking.bookingReference})`, html };
  }

  private when(ctx: BookingContext): string {
    const start = new Date(ctx.booking.startTime);
    const opts: Intl.DateTimeFormatOptions = {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    };
    return start.toLocaleString('en-US', opts);
  }

  private whenTime(ctx: BookingContext): string {
    return new Date(ctx.booking.startTime).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  }
}