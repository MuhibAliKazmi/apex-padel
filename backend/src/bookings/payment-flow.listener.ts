import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { BookingService } from './booking.service';
import { EVENTS } from '../common/events';

/**
 * Domain coordination: turns raw payment/persistence events into booking
 * state transitions. Kept separate from BookingService so booking logic
 * stays free of webhook concerns.
 */
@Injectable()
export class PaymentFlowListener {
  private readonly logger = new Logger(PaymentFlowListener.name);

  constructor(private readonly bookings: BookingService) {}

  @OnEvent(EVENTS.PAYMENT_PAID)
  async onPaymentPaid(payload: { bookingId: string; paymentId: string }): Promise<void> {
    try {
      const booking = await this.bookings.markConfirmedByPayment(payload.paymentId);
      this.logger.log(`Booking ${booking.bookingReference} confirmed after payment.`);
    } catch (err) {
      this.logger.error(
        `Failed to confirm booking ${payload.bookingId}: ${(err as Error).message}`,
      );
    }
  }

  @OnEvent(EVENTS.PAYMENT_FAILED)
  async onPaymentFailed(payload: { bookingId: string }): Promise<void> {
    // A failed payment releases the hold so the slot returns to the pool.
    await this.bookings.releaseHold(payload.bookingId);
  }
}

@Injectable()
export class HoldExpiryListener {
  private readonly logger = new Logger(HoldExpiryListener.name);

  constructor(private readonly bookings: BookingService) {}

  @OnEvent(EVENTS.HOLD_EXPIRED)
  onHoldExpired(payload: { bookingId: string }): void {
    this.logger.log(`Hold expired for booking ${payload.bookingId}`);
  }
}