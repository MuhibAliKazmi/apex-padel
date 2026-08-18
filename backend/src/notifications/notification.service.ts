import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OnEvent } from '@nestjs/event-emitter';
import { Booking } from '../database/models/booking.model';
import { Court } from '../database/models/court.model';
import { User } from '../database/models/user.model';
import { Notification } from '../database/models/notification.model';
import { EmailChannel } from './channels/email.channel';
import { EmailTemplates } from './email-templates.service';
import { EVENTS, EventPayload } from '../common/events';
import { SettingsService } from '../common/services/settings.service';
import { NOTIFICATION_CHANNEL, NOTIFICATION_TYPE } from '../common/domain.constants';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    private readonly email: EmailChannel,
    private readonly templates: EmailTemplates,
    private readonly settings: SettingsService,
    private readonly config: ConfigService,
  ) {}

  // ── Auth events ─────────────────────────────────────────────────────────

  @OnEvent(EVENTS.EMAIL_VERIFICATION)
  async onVerification(payload: EventPayload[typeof EVENTS.EMAIL_VERIFICATION]) {
    const user = await User.findByPk(payload.userId);
    if (!user) return;
    const appUrl = this.config.get<string>('FRONTEND_URL') ?? 'http://localhost:5173';
    const msg = this.templates.verification(payload.token, appUrl);
    await this.dispatch(user, NOTIFICATION_TYPE.EMAIL_VERIFICATION, msg.subject, msg.html, { token: payload.token });
  }

  @OnEvent(EVENTS.PASSWORD_RESET)
  async onPasswordReset(payload: EventPayload[typeof EVENTS.PASSWORD_RESET]) {
    const user = await User.findByPk(payload.userId);
    if (!user) return;
    const appUrl = this.config.get<string>('FRONTEND_URL') ?? 'http://localhost:5173';
    const msg = this.templates.passwordReset(payload.resetToken, appUrl);
    await this.dispatch(user, NOTIFICATION_TYPE.PASSWORD_RESET, msg.subject, msg.html);
  }

  // ── Booking events ───────────────────────────────────────────────────────

  @OnEvent(EVENTS.BOOKING_CONFIRMED)
  async onBookingConfirmed(payload: EventPayload[typeof EVENTS.BOOKING_CONFIRMED]) {
    const ctx = await this.loadContext(payload.bookingId);
    if (!ctx || !ctx.customer) return;
    const price = this.money(ctx.booking.totalAmount, ctx.booking.currency);
    const msg = this.templates.bookingConfirmed(ctx, price);
    await this.dispatch(ctx.customer, NOTIFICATION_TYPE.BOOKING_CONFIRMED, msg.subject, msg.html);
  }

  @OnEvent(EVENTS.PAYMENT_RECEIPT)
  async onPaymentReceipt(payload: EventPayload[typeof EVENTS.PAYMENT_RECEIPT]) {
    const ctx = await this.loadContext(payload.bookingId);
    if (!ctx || !ctx.customer) return;
    const price = this.money(ctx.booking.totalAmount, ctx.booking.currency);
    const msg = this.templates.paymentReceipt(ctx, price);
    await this.dispatch(ctx.customer, NOTIFICATION_TYPE.PAYMENT_RECEIPT, msg.subject, msg.html);
  }

  @OnEvent(EVENTS.BOOKING_CANCELLED)
  async onBookingCancelled(payload: EventPayload[typeof EVENTS.BOOKING_CANCELLED]) {
    const ctx = await this.loadContext(payload.bookingId);
    if (!ctx || !ctx.customer) return;
    const refund = payload.refundIssued
      ? this.money(ctx.booking.totalAmount, ctx.booking.currency)
      : null;
    const msg = this.templates.bookingCancelled(ctx, refund);
    await this.dispatch(ctx.customer, NOTIFICATION_TYPE.BOOKING_CANCELLED, msg.subject, msg.html);
  }

  @OnEvent(EVENTS.BOOKING_RESCHEDULED)
  async onBookingRescheduled(payload: EventPayload[typeof EVENTS.BOOKING_RESCHEDULED]) {
    const ctx = await this.loadContext(payload.bookingId);
    if (!ctx || !ctx.customer) return;
    const price = this.money(ctx.booking.totalAmount, ctx.booking.currency);
    const msg = this.templates.bookingRescheduled(ctx, price);
    await this.dispatch(ctx.customer, NOTIFICATION_TYPE.BOOKING_RESCHEDULED, msg.subject, msg.html);
  }

  @OnEvent(EVENTS.HOLD_EXPIRED)
  async onHoldExpired(payload: EventPayload[typeof EVENTS.HOLD_EXPIRED]) {
    const ctx = await this.loadContext(payload.bookingId);
    if (!ctx || !ctx.customer) return;
    const msg = this.templates.holdExpired(ctx.booking, ctx.court, ctx.venue.name);
    await this.dispatch(ctx.customer, NOTIFICATION_TYPE.HOLD_EXPIRED, msg.subject, msg.html);
  }

  @OnEvent(EVENTS.BOOKING_REMINDER_DUE)
  async onReminder(payload: EventPayload[typeof EVENTS.BOOKING_REMINDER_DUE]) {
    const ctx = await this.loadContext(payload.bookingId);
    if (!ctx || !ctx.customer) return;
    const msg = this.templates.bookingReminder(ctx);
    await this.dispatch(ctx.customer, NOTIFICATION_TYPE.BOOKING_REMINDER, msg.subject, msg.html);
  }

  // ── Internals ────────────────────────────────────────────────────────────

  private async dispatch(
    user: User,
    type: (typeof NOTIFICATION_TYPE)[keyof typeof NOTIFICATION_TYPE],
    subject: string,
    html: string,
    metadata?: Record<string, unknown>,
  ): Promise<void> {
    const record = await Notification.create({
      userId: user.id,
      channel: NOTIFICATION_CHANNEL.EMAIL,
      type,
      destination: user.email,
      subject,
      body: html,
      metadata: metadata ?? null,
      status: 'QUEUED',
    });

    try {
      await this.email.send({ to: user.email, subject, html });
      record.status = 'SENT';
    } catch (err) {
      record.status = 'FAILED';
      record.error = (err as Error).message.slice(0, 1000);
      this.logger.error(`Failed to email ${type} to ${user.email}: ${(err as Error).message}`);
    }
    await record.save();
  }

  private async loadContext(bookingId: string): Promise<{
    booking: Booking;
    court: Court;
    customer: User | null;
    venue: { name: string; address: string };
  } | null> {
    const booking = await Booking.findByPk(bookingId);
    if (!booking) return null;
    const [court, customer, venue] = await Promise.all([
      Court.findByPk(booking.courtId),
      booking.userId ? User.findByPk(booking.userId) : Promise.resolve(null),
      this.settings.get('venue'),
    ]);
    if (!court) return null;
    return { booking, court, customer, venue };
  }

  private money(amount: number, currency: string): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  }
}