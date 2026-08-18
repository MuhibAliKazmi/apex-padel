import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Op } from 'sequelize';
import { Booking } from '../database/models/booking.model';
import { Notification } from '../database/models/notification.model';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { EVENTS } from '../common/events';
import { BOOKING_STATUS, NOTIFICATION_TYPE } from '../common/domain.constants';

@Injectable()
export class BookingReminderService {
  private readonly logger = new Logger(BookingReminderService.name);

  constructor(private readonly events: EventEmitter2) {}

  @Cron(CronExpression.EVERY_10_MINUTES)
  async sendDueReminders(): Promise<void> {
    const now = Date.now();
    const windowMs = 3 * 3_600_000;

    const bookings = await Booking.findAll({
      where: {
        status: BOOKING_STATUS.CONFIRMED,
        startTime: { [Op.gt]: new Date(now), [Op.lt]: new Date(now + windowMs) },
      },
      limit: 50,
    });

    for (const booking of bookings) {
      const recent = await Notification.findAll({
        where: {
          type: NOTIFICATION_TYPE.BOOKING_REMINDER,
          createdAt: { [Op.gt]: new Date(now - 26 * 3_600_000) },
        },
        attributes: ['metadata'],
        limit: 200,
      });
      const already = recent.some((n) => {
        const meta = n.getDataValue('metadata') as Record<string, string> | null;
        return meta && meta.bookingId === booking.id;
      });
      if (already) continue;
      void this.events.emitAsync(EVENTS.BOOKING_REMINDER_DUE, { bookingId: booking.id });
    }
  }
}