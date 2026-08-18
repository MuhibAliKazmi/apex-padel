import { Injectable } from '@nestjs/common';
import { Op } from 'sequelize';
import { Booking } from '../database/models/booking.model';
import { Court } from '../database/models/court.model';
import { Payment } from '../database/models/payment.model';
import { CourtBlock } from '../database/models/court-block.model';
import { VenueTimeService } from '../common/services/venue-time.service';
import { SettingsService } from '../common/services/settings.service';
import { BOOKING_STATUS, COURT_STATUS, PAYMENT_STATUS } from '../common/domain.constants';
import { parseTimeToMinutes } from '../common/utils/time.utils';

@Injectable()
export class OverviewService {
  constructor(
    private readonly time: VenueTimeService,
    private readonly settings: SettingsService,
  ) {}

  /** Today's operational snapshot — what staff actually need to know. */
  async todayOverview() {
    const todayLocal = await this.time.today();
    const venueSettings = await this.settings.getSettings();
    const openMinutes = parseTimeToMinutes(venueSettings.operatingHours.openTime);
    const dayStart = await this.time.localDateToUtc(todayLocal, venueSettings.operatingHours.openTime);
    const dayEnd = await this.time.localDateToUtc(todayLocal, venueSettings.operatingHours.closeTime);
    const now = new Date();

    const [bookings, payments, courts, blocks] = await Promise.all([
      Booking.findAll({
        where: {
          startTime: { [Op.gte]: dayStart, [Op.lt]: dayEnd },
          status: {
            [Op.in]: [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.HELD, BOOKING_STATUS.PENDING],
          },
        },
        order: [['startTime', 'ASC']],
        limit: 200,
      }),
      Payment.findAll({
        where: {
          status: { [Op.in]: [PAYMENT_STATUS.PAID, PAYMENT_STATUS.FAILED] },
          updatedAt: { [Op.gte]: dayStart },
        },
      }),
      Court.findAll({ order: [['sortOrder', 'ASC']] }),
      CourtBlock.findAll({
        where: { startsAt: { [Op.lt]: dayEnd }, endsAt: { [Op.gt]: dayStart } },
      }),
    ]);

    const revenueToday = payments
      .filter((p) => p.status === PAYMENT_STATUS.PAID)
      .reduce((sum, p) => sum + Number(p.amount), 0);

    const upcoming = bookings.filter((b) => b.startTime.getTime() > now.getTime());
    const live = bookings.filter((b) => b.startTime.getTime() <= now.getTime() && b.endTime.getTime() > now.getTime());

    const occupancy = courts.map((court) => {
      const block = blocks.find((bl) => bl.courtId === court.id);
      const current = live.find((b) => b.courtId === court.id);
      let status: 'FREE' | 'IN_USE' | 'BOOKED_SOON' | 'BLOCKED' | 'CLOSED' | 'MAINTENANCE' = 'FREE';
      let until: Date | null = null;
      if (court.status === COURT_STATUS.CLOSED) status = 'CLOSED';
      else if (court.status === COURT_STATUS.MAINTENANCE) status = 'MAINTENANCE';
      else if (block) status = 'BLOCKED';
      else if (current) {
        status = 'IN_USE';
        until = current.endTime;
      } else {
        const next = upcoming.find((b) => b.courtId === court.id);
        if (next) {
          status = 'BOOKED_SOON';
          until = next.startTime;
        }
      }
      return { courtId: court.id, courtName: court.name, status, until };
    });

    const cancelledToday = await Booking.count({
      where: {
        cancelledAt: { [Op.gte]: dayStart },
        status: { [Op.in]: [BOOKING_STATUS.CANCELLED, BOOKING_STATUS.REFUNDED] },
      },
    });

    return {
      date: todayLocal,
      currency: venueSettings.currency,
      revenueToday,
      bookingsToday: bookings.length,
      confirmedToday: bookings.filter((b) => b.status === BOOKING_STATUS.CONFIRMED).length,
      heldToday: bookings.filter((b) => b.status === BOOKING_STATUS.HELD).length,
      cancelledToday,
      paymentIssues: {
        failedToday: payments.filter((p) => p.status === PAYMENT_STATUS.FAILED).length,
      },
      unavailableCourts: courts.filter((c) => c.status !== COURT_STATUS.AVAILABLE).length,
      occupancy,
      upcomingBookings: upcoming.slice(0, 8).map((b) => ({
        id: b.id,
        bookingReference: b.bookingReference,
        courtId: b.courtId,
        startTime: b.startTime,
        endTime: b.endTime,
        status: b.status,
        totalAmount: Number(b.totalAmount),
        currency: b.currency,
      })),
      venue: {
        openTime: venueSettings.operatingHours.openTime,
        closeTime: venueSettings.operatingHours.closeTime,
        timezone: venueSettings.venue.timezone,
      },
    };
  }
}