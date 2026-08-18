import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Op, Transaction } from 'sequelize';
import { Payment } from '../database/models/payment.model';
import { Booking } from '../database/models/booking.model';
import { PaymentProvider } from './payment-provider.interface';
import { MockPaymentProvider } from './providers/mock-payment.provider';
import { StripePaymentProvider } from './providers/stripe-payment.provider';
import {
  BOOKING_STATUS,
  PAYMENT_PROVIDER,
  PAYMENT_STATUS,
} from '../common/domain.constants';
import { EVENTS } from '../common/events';
import { SettingsService } from '../common/services/settings.service';

export interface WebhookResult {
  idempotent: boolean;
  bookingId?: string;
}

@Injectable()
export class PaymentService {
  private readonly providers: Map<string, PaymentProvider>;

  constructor(
    private readonly mockProvider: MockPaymentProvider,
    private readonly stripeProvider: StripePaymentProvider,
    private readonly settings: SettingsService,
    private readonly events: EventEmitter2,
  ) {
    const registry: Array<[string, PaymentProvider]> = [
      [mockProvider.name, mockProvider],
      [stripeProvider.name, stripeProvider],
    ];
    this.providers = new Map(registry);
  }

  provider(name: string): PaymentProvider {
    const provider = this.providers.get(name);
    if (!provider) throw new BadRequestException(`Unknown payment provider "${name}".`);
    return provider;
  }

  /** Active provider for new customer payment sessions. */
  activeProvider(): PaymentProvider {
    return this.mockProvider;
  }

  /** Create (or return the existing) payment session for a held booking. */
  async createPaymentSession(
    actorId: string,
    bookingId: string,
  ): Promise<{ payment: ReturnType<Payment['toJson']>; requiresConfirmation: boolean }> {
    const booking = await Booking.findByPk(bookingId);
    if (!booking || (booking.userId !== null && booking.userId !== actorId)) {
      throw new NotFoundException('Booking not found.');
    }

    if (booking.status !== BOOKING_STATUS.HELD) {
      throw new BadRequestException(
        `This booking cannot be paid (status: ${booking.status.toLowerCase()}).`,
      );
    }

    let payment = await Payment.findOne({ where: { bookingId } });
    if (!payment) {
      const provider = this.activeProvider();
      const providerPayment = await provider.createPayment({
        amount: booking.totalAmount,
        currency: booking.currency,
        bookingReference: booking.bookingReference,
      });
      payment = await Payment.create({
        bookingId: booking.id,
        provider: provider.name,
        providerPaymentId: providerPayment.providerPaymentId,
        amount: booking.totalAmount,
        currency: booking.currency,
        status: PAYMENT_STATUS.PENDING,
      });
    }

    if (payment.status === PAYMENT_STATUS.PAID) {
      throw new BadRequestException('This booking is already paid.');
    }
    if (payment.status === PAYMENT_STATUS.REFUNDED) {
      throw new BadRequestException('This payment was refunded.');
    }

    return { payment: payment.toJson(), requiresConfirmation: true };
  }

  /**
   * The ONLY path that records a successful/failed payment is the webhook,
   * which is signature-verified. The mock provider's "confirm" endpoint simply
   * feeds a signed event through the same pipeline.
   */
  async verifyAndApplyWebhook(
    providerName: string,
    rawBody: string,
    signature: string | undefined,
  ): Promise<WebhookResult> {
    const provider = this.provider(providerName);
    if (!provider.verifySignature(rawBody, signature)) {
      throw new BadRequestException('Invalid webhook signature.');
    }
    const event = provider.parseEvent(rawBody);
    return this.applyProviderEvent(event.eventId, event.type, event.providerPaymentId);
  }

  /**
   * Idempotent application of a provider event. A duplicate eventId returns
   * the existing outcome and never causes a second charge or double booking.
   * The status transition is atomic: only the row update with
   * `providerEventId IS NULL` wins, so concurrent duplicate webhooks are safe.
   */
  private async applyProviderEvent(
    eventId: string,
    type: 'succeeded' | 'failed',
    providerPaymentId: string,
  ): Promise<WebhookResult> {
    const target = await Payment.findOne({ where: { providerPaymentId } });
    if (!target) {
      throw new NotFoundException('No payment matches this provider event.');
    }
    if (target.providerEventId) {
      return { idempotent: true, bookingId: target.bookingId };
    }

    if (type === 'succeeded') {
      const [affected] = await Payment.update(
        { status: PAYMENT_STATUS.PAID, providerEventId: eventId, paidAt: new Date() },
        { where: { id: target.id, providerEventId: null } },
      );
      if (affected === 0) {
        return { idempotent: true, bookingId: target.bookingId };
      }
      await this.events.emitAsync(EVENTS.PAYMENT_PAID, {
        bookingId: target.bookingId,
        paymentId: target.id,
      });
      void this.events.emitAsync(EVENTS.PAYMENT_RECEIPT, {
        bookingId: target.bookingId,
        paymentId: target.id,
      });
    } else {
      const [affected] = await Payment.update(
        { status: PAYMENT_STATUS.FAILED, providerEventId: eventId },
        { where: { id: target.id, providerEventId: null } },
      );
      if (affected === 0) {
        return { idempotent: true, bookingId: target.bookingId };
      }
      await this.events.emitAsync(EVENTS.PAYMENT_FAILED, { bookingId: target.bookingId });
    }

    return { idempotent: false, bookingId: target.bookingId };
  }

  /** Refund a paid payment for a booking (used by cancellations). */
  async refundForBooking(bookingId: string, tx?: Transaction): Promise<Payment | null> {
    const payment = await Payment.findOne({
      where: { bookingId, status: { [Op.in]: [PAYMENT_STATUS.PAID, PAYMENT_STATUS.PROCESSING] } },
      transaction: tx,
    });
    if (!payment) return null;

    const provider = this.provider(payment.provider);
    await provider.refund(payment.providerPaymentId);

    payment.status = PAYMENT_STATUS.REFUNDED;
    payment.refundedAt = new Date();
    await payment.save({ transaction: tx });

    const booking = await Booking.findByPk(bookingId, { transaction: tx });
    if (booking && booking.status === BOOKING_STATUS.CANCELLED) {
      booking.status = BOOKING_STATUS.REFUNDED;
      await booking.save({ transaction: tx });
    }

    void this.events.emitAsync(EVENTS.PAYMENT_REFUNDED, {
      bookingId,
      refundAmount: Number(payment.amount),
    });
    return payment;
  }

  /** Internal payment record for staff-created bookings (pay at venue etc.). */
  async createInternalPayment(
    bookingId: string,
    amount: number,
    currency: string,
    status: 'PAID' | 'PENDING' | 'PROCESSING',
    tx?: Transaction,
  ): Promise<Payment> {
    const existing = await Payment.findOne({ where: { bookingId }, transaction: tx });
    if (existing) return existing;

    const providerPaymentId =
      status === 'PAID'
        ? `walkin_paid_${bookingId.slice(0, 12)}`
        : `walkin_pending_${bookingId.slice(0, 12)}`;

    return Payment.create(
      {
        bookingId,
        provider: PAYMENT_PROVIDER.MOCK,
        providerPaymentId,
        amount,
        currency,
        status: status as Payment['status'],
        paidAt: status === 'PAID' ? new Date() : null,
      },
      { transaction: tx },
    );
  }

  /** Cash payment recorded at the venue for a confirmed booking. */
  async recordCashPayment(bookingId: string): Promise<Payment> {
    const booking = await Booking.findByPk(bookingId);
    if (!booking) throw new NotFoundException('Booking not found.');
    if (booking.status === BOOKING_STATUS.CANCELLED) {
      throw new BadRequestException('Cancelled bookings cannot be paid.');
    }
    const payment = await this.createInternalPayment(
      bookingId,
      booking.totalAmount,
      booking.currency,
      'PAID',
    );
    if (booking.status !== BOOKING_STATUS.CONFIRMED) {
      booking.status = BOOKING_STATUS.CONFIRMED;
      booking.holdExpiresAt = null;
      await booking.save();
    }
    void this.events.emitAsync(EVENTS.PAYMENT_PAID, { bookingId, paymentId: payment.id });
    return payment;
  }
}