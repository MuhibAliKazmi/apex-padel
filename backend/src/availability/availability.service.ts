import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Op, Transaction } from 'sequelize';
import { Court } from '../database/models/court.model';
import { Booking } from '../database/models/booking.model';
import { CourtBlock } from '../database/models/court-block.model';
import { SettingsService } from '../common/services/settings.service';
import { VenueTimeService } from '../common/services/venue-time.service';
import { PricingService } from '../pricing/pricing.service';
import {
  ACTIVE_BOOKING_STATUSES,
  COURT_STATUS,
} from '../common/domain.constants';
import {
  parseTimeToMinutes,
  roundUpToSlot,
  overlaps,
} from '../common/utils/time.utils';

export interface AvailabilitySlot {
  startTime: string;
  endTime: string;
  startUtc: string;
  endUtc: string;
  price: number;
  currency: string;
}

export interface CourtAvailability {
  court: ReturnType<Court['toJson']>;
  slots: AvailabilitySlot[];
  blocked: boolean;
}

interface OccupiedRange {
  start: Date;
  end: Date;
  kind: 'booking' | 'block';
  reason?: string;
}

@Injectable()
export class AvailabilityService {
  constructor(
    private readonly settings: SettingsService,
    private readonly time: VenueTimeService,
    private readonly pricing: PricingService,
  ) {}

  /**
   * Availability for all four courts on a venue-local date.
   * The frontend must never compute authoritative availability.
   */
  async getAvailability(date: string, durationMinutes: number, courtId?: string): Promise<CourtAvailability[]> {
    await this.validateDate(date);
    const duration = await this.validateDuration(durationMinutes);

    const courts = courtId
      ? [await this.getCourt(courtId)]
      : await Court.findAll({ order: [['sortOrder', 'ASC']] });

    const occupied = await this.occupiedRangesForDate(
      date,
      duration,
      courtId ? [courtId] : courts.map((c) => c.id),
    );

    const settings = await this.settings.getSettings();
    const interval = settings.slotIntervalMinutes;
    const open = parseTimeToMinutes(settings.operatingHours.openTime);
    const close = parseTimeToMinutes(settings.operatingHours.closeTime);

    const result: CourtAvailability[] = [];
    for (const court of courts) {
      const courtOccupied = occupied.get(court.id) ?? [];
      const courtBlocked = court.status !== COURT_STATUS.AVAILABLE ||
        courtOccupied.some((o) => o.kind === 'block');

      const slots: AvailabilitySlot[] = [];
      const firstStart = roundUpToSlot(open, interval);
      for (let start = firstStart; start + duration <= close; start += interval) {
        const startUtc = await this.time.localDateToUtc(date, this.minutesToStr(start));
        const endUtc = new Date(startUtc.getTime() + duration * 60000);

        if (startUtc.getTime() <= Date.now() + 5 * 60_000) {
          continue;
        }

        const occupiedHere = courtOccupied.filter((o) => overlaps(startUtc, endUtc, o.start, o.end));
        if (occupiedHere.length > 0) {
          continue;
        }

        const price = await this.pricing.calculatePrice({ court, startTime: startUtc, endTime: endUtc });
        slots.push({
          startTime: this.minutesToStr(start),
          endTime: this.minutesToStr(start + duration),
          startUtc: startUtc.toISOString(),
          endUtc: endUtc.toISOString(),
          price: price.amount,
          currency: price.currency,
        });
      }

      result.push({ court: court.toJson(), slots, blocked: courtBlocked });
    }

    return result;
  }

  /**
   * Authoritative conflict check. MUST be called inside the same
   * transaction that creates the booking.
   * Returns falsy when the slot is free; otherwise the reason.
   */
  async findConflict(
    courtId: string,
    startTime: Date,
    endTime: Date,
    options?: { transaction?: Transaction; excludeBookingId?: string },
  ): Promise<{ reason: string } | null> {
    const where: Record<string, unknown> = {
      courtId,
      status: { [Op.in]: ACTIVE_BOOKING_STATUSES },
      startTime: { [Op.lt]: endTime },
      endTime: { [Op.gt]: startTime },
    };
    if (options?.excludeBookingId) {
      where.id = { [Op.ne]: options.excludeBookingId };
    }

    const booking = await Booking.findOne({
      where,
      transaction: options?.transaction,
      order: [['createdAt', 'ASC']],
    });
    if (booking) {
      return { reason: `Court is already booked at this time (${booking.bookingReference}).` };
    }

    const block = await CourtBlock.findOne({
      where: {
        courtId,
        startsAt: { [Op.lt]: endTime },
        endsAt: { [Op.gt]: startTime },
      },
      transaction: options?.transaction,
    });
    if (block) {
      return { reason: `This time is blocked: ${block.reason}.` };
    }

    const court = await Court.findByPk(courtId, { transaction: options?.transaction });
    if (!court) {
      return { reason: 'Court does not exist.' };
    }
    if (court.status !== COURT_STATUS.AVAILABLE) {
      return { reason: `Court is currently ${court.status.toLowerCase()}.` };
    }

    return null;
  }

  /** All occupied ranges (bookings + blocks) for one venue-local date. */
  private async occupiedRangesForDate(
    date: string,
    duration: number,
    courtIds: string[],
  ): Promise<Map<string, OccupiedRange[]>> {
    const settings = await this.settings.getSettings();
    const open = parseTimeToMinutes(settings.operatingHours.openTime);
    const close = parseTimeToMinutes(settings.operatingHours.closeTime);
    const dayStartUtc = await this.time.localDateToUtc(date, this.minutesToStr(open));
    const dayEndUtc = await this.time.localDateToUtc(date, this.minutesToStr(close));

    const bookings = await Booking.findAll({
      where: {
        courtId: { [Op.in]: courtIds },
        status: { [Op.in]: ACTIVE_BOOKING_STATUSES },
        startTime: { [Op.lt]: dayEndUtc },
        endTime: { [Op.gt]: dayStartUtc },
      },
    });
    const blocks = await CourtBlock.findAll({
      where: {
        courtId: { [Op.in]: courtIds },
        startsAt: { [Op.lt]: new Date(dayEndUtc.getTime() + duration * 60000) },
        endsAt: { [Op.gt]: dayStartUtc },
      },
    });

    const map = new Map<string, OccupiedRange[]>();
    const push = (id: string, range: OccupiedRange) => {
      if (!map.has(id)) map.set(id, []);
      map.get(id)!.push(range);
    };
    for (const b of bookings) {
      push(b.courtId, { start: b.startTime, end: b.endTime, kind: 'booking' });
    }
    for (const b of blocks) {
      push(b.courtId, { start: b.startsAt, end: b.endsAt, kind: 'block', reason: b.reason });
    }
    return map;
  }

  /** Full schedule for the admin calendar: bookings + blocks for a date. */
  async getSchedule(date: string, courtId?: string): Promise<{
    date: string;
    courts: Array<{
      court: ReturnType<Court['toJson']>;
      bookings: Array<ReturnType<Booking['toJson']> & { customerName?: string | null }>;
      blocks: Array<ReturnType<CourtBlock['toJson']>>;
    }>;
  }> {
    await this.validateDate(date);
    const settings = await this.settings.getSettings();
    const open = parseTimeToMinutes(settings.operatingHours.openTime);
    const close = parseTimeToMinutes(settings.operatingHours.closeTime);
    const dayStartUtc = await this.time.localDateToUtc(date, this.minutesToStr(open));
    const dayEndUtc = await this.time.localDateToUtc(date, this.minutesToStr(close));

    const courts = courtId ? [await this.getCourt(courtId)] : await Court.findAll({ order: [['sortOrder', 'ASC']] });

    const bookings = await Booking.findAll({
      where: {
        courtId: { [Op.in]: courts.map((c) => c.id) },
        startTime: { [Op.lt]: dayEndUtc },
        endTime: { [Op.gt]: dayStartUtc },
      },
      include: [{ association: 'customer', attributes: ['id', 'firstName', 'lastName', 'email'] }],
      order: [['startTime', 'ASC']],
    });
    const blocks = await CourtBlock.findAll({
      where: {
        courtId: { [Op.in]: courts.map((c) => c.id) },
        startsAt: { [Op.lt]: dayEndUtc },
        endsAt: { [Op.gt]: dayStartUtc },
      },
      order: [['startsAt', 'ASC']],
    });

    const userModel = await import('../database/models/user.model');

    return {
      date,
      courts: courts.map((court) => {
        const courtBookings = bookings
          .filter((b) => b.courtId === court.id)
          .map((b) => {
            const json = b.toJson();
            const customer = b.get('customer') as {
              firstName?: string;
              lastName?: string;
              email?: string;
            } | null;
            return {
              ...json,
              customerName: customer ? `${customer.firstName} ${customer.lastName}` : 'Walk-in',
              customerEmail: customer?.email ?? null,
            };
          });
        return {
          court: court.toJson(),
          bookings: courtBookings,
          blocks: blocks.filter((b) => b.courtId === court.id).map((b) => b.toJson()),
        };
      }),
    };
  }

  async validateDate(date: string): Promise<void> {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new BadRequestException('Date must be in YYYY-MM-DD format.');
    }
  }

  private async validateDuration(durationMinutes: number): Promise<number> {
    const settings = await this.settings.getSettings();
    const raw = Number(durationMinutes);
    if (!Number.isInteger(raw) || raw < settings.minBookingMinutes || raw > settings.maxBookingMinutes) {
      throw new BadRequestException(
        `Booking duration must be between ${settings.minBookingMinutes} and ${settings.maxBookingMinutes} minutes.`,
      );
    }
    if (raw % settings.slotIntervalMinutes !== 0) {
      throw new BadRequestException(
        `Booking duration must be a multiple of ${settings.slotIntervalMinutes} minutes.`,
      );
    }
    return raw;
  }

  private async getCourt(courtId: string): Promise<Court> {
    const court = await Court.findByPk(courtId);
    if (!court) throw new NotFoundException('Court not found.');
    return court;
  }

  private minutesToStr(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
}