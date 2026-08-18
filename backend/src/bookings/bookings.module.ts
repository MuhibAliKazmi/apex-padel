import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { BookingsController, AdminBookingsController } from './bookings.controller';
import { BookingService } from './booking.service';
import { CancellationPolicyService } from './cancellation-policy.service';
import { PaymentFlowListener, HoldExpiryListener } from './payment-flow.listener';
import { BookingHousekeepingService } from './booking-housekeeping.service';
import { PricingModule } from '../pricing/pricing.module';
import { AvailabilityModule } from '../availability/availability.module';
import { PaymentsModule } from '../payments/payments.module';

@Module({
  imports: [ScheduleModule, PricingModule, AvailabilityModule, PaymentsModule],
  controllers: [BookingsController, AdminBookingsController],
  providers: [
    BookingService,
    CancellationPolicyService,
    PaymentFlowListener,
    HoldExpiryListener,
    BookingHousekeepingService,
  ],
  exports: [BookingService],
})
export class BookingsModule {}