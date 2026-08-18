import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { BookingService } from './booking.service';

@Injectable()
export class BookingHousekeepingService {
  private readonly logger = new Logger(BookingHousekeepingService.name);

  constructor(private readonly bookings: BookingService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async expireHolds(): Promise<void> {
    const count = await this.bookings.expireStaleHolds();
    if (count > 0) {
      this.logger.log(`Expired ${count} stale booking hold(s).`);
    }
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async completePast(): Promise<void> {
    const count = await this.bookings.completePastBookings();
    if (count > 0) {
      this.logger.log(`Completed ${count} finished booking(s).`);
    }
  }
}