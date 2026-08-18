import { Injectable } from '@nestjs/common';
import { Booking } from '../database/models/booking.model';
import { SettingsService } from '../common/services/settings.service';
import { BOOKING_STATUS, PAYMENT_STATUS } from '../common/domain.constants';

export interface CancellationDecision {
  allowed: boolean;
  refundPercent: number;
  message: string | null;
}

/**
 * The venue's cancellation policy lives here, driven by configurable
 * settings — never hardcoded in controllers or React.
 */
@Injectable()
export class CancellationPolicyService {
  constructor(private readonly settings: SettingsService) {}

  async evaluate(booking: Booking, force = false): Promise<CancellationDecision> {
    const policy = await this.settings.get('cancellationPolicy');

    if (booking.status === BOOKING_STATUS.COMPLETED) {
      return {
        allowed: force,
        refundPercent: policy.noShowRefundPercent ?? 0,
        message: 'Completed bookings can no longer be cancelled.',
      };
    }

    const startsInHours = (booking.startTime.getTime() - Date.now()) / 3_600_000;

    if (startsInHours <= 0) {
      return {
        allowed: force,
        refundPercent: policy.noShowRefundPercent ?? 0,
        message: 'This booking has already started. No refund is available.',
      };
    }

    if (startsInHours < policy.hoursBeforeStart) {
      return {
        allowed: force,
        refundPercent: 0,
        message: `Cancellations less than ${policy.hoursBeforeStart} hours before the start time are not refunded.`,
      };
    }

    return {
      allowed: true,
      refundPercent: policy.refundPercent,
      message: null,
    };
  }
}