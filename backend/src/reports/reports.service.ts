import { Injectable } from '@nestjs/common';
import { Op, QueryTypes } from 'sequelize';
import { Inject } from '@nestjs/common';
import { Sequelize } from 'sequelize';
import { Booking } from '../database/models/booking.model';
import { Court } from '../database/models/court.model';
import { Payment } from '../database/models/payment.model';
import { VenueTimeService } from '../common/services/venue-time.service';
import { SettingsService } from '../common/services/settings.service';
import {
  BOOKING_STATUS,
  PAYMENT_STATUS,
} from '../common/domain.constants';
import { parseTimeToMinutes } from '../common/utils/time.utils';

export interface RevenuePoint {
  label: string;
  amount: number;
}

export interface RevenueReport {
  today: number;
  week: number;
  month: number;
  byDay: RevenuePoint[];
}

export interface BookingsReport {
  total: number;
  byStatus: Record<string, number>;
  today: number;
}

export interface UtilizationReport {
  courtId: string;
  courtName: string;
  bookedMinutes: number;
  availableMinutes: number;
  utilizationPercent: number;
}

@Injectable()
export class ReportsService {
  constructor(
    @Inject('SEQUELIZE') private readonly sequelize: Sequelize,
    private readonly time: VenueTimeService,
    private readonly settings: SettingsService,
  ) {}

  async revenueReport(): Promise<RevenueReport> {
    const settings = await this.settings.getSettings();
    const paidWhere = { status: PAYMENT_STATUS.PAID };
    const todayLocal = await this.time.today();
    const openMinutes = parseTimeToMinutes(settings.operatingHours.openTime);
    const dayStart = await this.time.localDateToUtc(todayLocal, '00:00');

    const [today, week, month] = await Promise.all([
      Payment.sum('amount', { where: { ...paidWhere, paidAt: { [Op.gte]: dayStart } } }),
      Payment.sum('amount', {
        where: { ...paidWhere, paidAt: { [Op.gte]: new Date(Date.now() - 7 * 86_400_000) } },
      }),
      Payment.sum('amount', {
        where: { ...paidWhere, paidAt: { [Op.gte]: new Date(Date.now() - 30 * 86_400_000) } },
      }),
    ]);

    const byDay: RevenuePoint[] = [];
    for (let i = 6; i >= 0; i--) {
      const start = new Date(Date.now() - i * 86_400_000);
      const end = new Date(start.getTime() + 86_400_000);
      const sum = await Payment.sum('amount', {
        where: { ...paidWhere, paidAt: { [Op.gte]: start, [Op.lt]: end } },
      });
      byDay.push({
        label: start.toISOString().slice(0, 10),
        amount: sum ?? 0,
      });
    }

    return { today: today ?? 0, week: week ?? 0, month: month ?? 0, byDay };
  }

  async bookingsReport(): Promise<BookingsReport> {
    const statuses = Object.values(BOOKING_STATUS);
    const groups = (await Booking.findAll({
      attributes: ['status', [this.sequelize.fn('COUNT', this.sequelize.col('id')), 'count']],
      group: ['status'],
      raw: true,
    })) as unknown as Array<{ status: string; count: string }>;

    const byStatus: Record<string, number> = {};
    for (const s of statuses) byStatus[s] = 0;
    for (const g of groups) byStatus[g.status] = Number(g.count);

    const todayLocal = await this.time.today();
    const dayStart = await this.time.localDateToUtc(todayLocal, '00:00');

    return {
      total: groups.reduce((acc, g) => acc + Number(g.count), 0),
      byStatus,
      today: await Booking.count({
        where: {
          startTime: { [Op.gte]: dayStart },
          status: { [Op.in]: [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.HELD, BOOKING_STATUS.PENDING] },
        },
      }),
    };
  }

  async utilizationReport(startLocal: string, endLocal: string): Promise<UtilizationReport[]> {
    const settings = await this.settings.getSettings();
    const openMinutes = parseTimeToMinutes(settings.operatingHours.openTime);
    const closeMinutes = parseTimeToMinutes(settings.operatingHours.closeTime);
    const openMinutesPerDay = closeMinutes - openMinutes;

    const startUtc = await this.time.localDateToUtc(startLocal, settings.operatingHours.openTime);
    const endUtc = await this.time.localDateToUtc(endLocal, settings.operatingHours.closeTime);

    const days = Math.max(1, Math.round((endUtc.getTime() - startUtc.getTime()) / 86_400_000));
    const availableMinutesTotal = days * 4 * openMinutesPerDay;

    const courts = await Court.findAll({ order: [['sortOrder', 'ASC']] });
    const result: UtilizationReport[] = [];

    for (const court of courts) {
      const rows = (await this.sequelize.query(
        `SELECT
           COALESCE(SUM(
             (strftime('%s', min(b.end_time, :endUtc)) - strftime('%s', max(b.start_time, :startUtc)))
             * CASE WHEN max(b.start_time, :startUtc) < min(b.end_time, :endUtc) THEN 1 ELSE 0 END
           ), 0) AS minutes,
           COUNT(*) AS bookings
         FROM bookings b
         WHERE b.court_id = :courtId
           AND b.status IN (:statuses)
           AND b.start_time < :endUtc
           AND b.end_time > :startUtc`,
        {
          replacements: {
            courtId: court.id,
            startUtc,
            endUtc,
            statuses: [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.COMPLETED],
          },
          type: QueryTypes.SELECT,
        },
      )) as Array<{ minutes: number; bookings?: string }>;

      const minutes = Number(rows[0]?.minutes ?? 0);
      const occupiedPerDay = minutes / days;
      const utilizationPercent =
        openMinutesPerDay > 0
          ? Math.round((occupiedPerDay / openMinutesPerDay) * 1000) / 10
          : 0;

      result.push({
        courtId: court.id,
        courtName: court.name,
        bookedMinutes: Math.round(minutes),
        availableMinutes: Math.round((days * openMinutesPerDay * 4) / 4),
        utilizationPercent,
      });
    }

    return result;
  }

  async popularSlots(days: number): Promise<Array<{ hour: string; bookings: number }>> {
    const since = new Date(Date.now() - days * 86_400_000);
    const rows = (await this.sequelize.query(
      `SELECT strftime('%H', start_time) AS hour, COUNT(*) AS bookings
       FROM bookings
       WHERE status IN (:statuses) AND start_time > :since
       GROUP BY hour
       ORDER BY bookings DESC`,
      {
        replacements: { statuses: [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.COMPLETED], since },
        type: QueryTypes.SELECT,
      },
    )) as Array<{ hour: string; bookings: number }>;

    return rows.map((r) => ({ hour: `${r.hour}:00`, bookings: Number(r.bookings) }));
  }

  async paymentIssues(): Promise<Array<Record<string, unknown>>> {
    const rows = await Payment.findAll({
      where: {
        status: { [Op.in]: [PAYMENT_STATUS.FAILED, PAYMENT_STATUS.PENDING] },
        updatedAt: { [Op.gte]: new Date(Date.now() - 7 * 86_400_000) },
      },
      include: [{ association: 'booking', attributes: ['bookingReference', 'status', 'startTime'] }],
      order: [['updatedAt', 'DESC']],
      limit: 20,
    });
    return rows.map((p) => ({
      id: p.id,
      providerPaymentId: p.providerPaymentId,
      status: p.status,
      amount: Number(p.amount),
      currency: p.currency,
      bookingReference: (p.get('booking') as { bookingReference?: string } | null)?.bookingReference ?? null,
      updatedAt: p.updatedAt,
    }));
  }
}