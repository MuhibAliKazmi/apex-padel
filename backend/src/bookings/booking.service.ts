import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { Sequelize, Transaction, Op } from 'sequelize';
import { Booking } from '../database/models/booking.model';
import { Court } from '../database/models/court.model';
import { BookingIdempotencyKey } from '../database/models/booking-idempotency-key.model';
import { User } from '../database/models/user.model';
import { SettingsService } from '../common/services/settings.service';
import { VenueTimeService } from '../common/services/venue-time.service';
import { PricingService } from '../pricing/pricing.service';
import { AvailabilityService } from '../availability/availability.service';
import { PaymentService } from '../payments/payment.service';
import { CancellationPolicyService } from './cancellation-policy.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { EVENTS } from '../common/events';
import {
  BOOKING_STATUS,
  BOOKING_SOURCE,
  PAYMENT_STATUS,
  BookingStatus,
} from '../common/domain.constants';
import { parseTimeToMinutes } from '../common/utils/time.utils';
import { AUDIT_ACTION } from '../common/domain.constants';

export interface BookingActor {
  id: string;
  role: string;
  ip?: string | null;
  userAgent?: string | null;
}

const MAX_RETRIES = 3;

@Injectable()
export class BookingService {
  private readonly logger = new Logger(BookingService.name);

  /**
   * Mutation serialization. SQLite is a single-writer engine: concurrent JS
   * transactions interleave at the driver level and break the connection
   * state. We therefore queue booking mutations on a process-wide mutex —
   * with one writer the in-transaction conflict re-check is authoritative,
   * which is exactly the relational guarantee needed. On PostgreSQL the
   * same code path runs under SERIALIZABLE with retry on serialization
   * failures (withRetry), so both engines stay correct without forking logic.
   */
  private mutationQueue: Promise<unknown> = Promise.resolve();

  private async runExclusive<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.mutationQueue.then(fn, fn);
    this.mutationQueue = run.catch(() => undefined);
    return run;
  }

  constructor(
    @Inject('SEQUELIZE') private readonly sequelize: Sequelize,
    private readonly settings: SettingsService,
    private readonly time: VenueTimeService,
    private readonly pricing: PricingService,
    private readonly availability: AvailabilityService,
    private readonly payment: PaymentService,
    private readonly cancellationPolicy: CancellationPolicyService,
    private readonly events: EventEmitter2,
  ) {}

  /** Customer self-service booking (creates a temporary hold). */
  async createCustomerBooking(
    actor: BookingActor & { id: string },
    dto: { courtId: string; date: string; time: string; durationMinutes: number },
    idempotencyKey?: string,
  ) {
    if (idempotencyKey) {
      const existing = await BookingIdempotencyKey.findOne({ where: { key: idempotencyKey } });
      if (existing) {
        const booking = await Booking.findByPk(existing.bookingId, { include: [{ association: 'court' }, { association: 'payment' }] });
        if (booking) {
          return { booking: this.serialize(booking), idempotent: true };
        }
      }
    }

    const { startUtc, endUtc, court, durationMinutes } = await this.buildTimeWindow(dto);

    const holdMinutes = await this.settings.get('holdDurationMinutes');

return this.runExclusive(() =>
      this.withRetry(() =>
        this.sequelize.transaction(
          { isolationLevel: Transaction.ISOLATION_LEVELS.SERIALIZABLE },
          async (tx) => {
            const conflict = await this.availability.findConflict(court.id, startUtc, endUtc, {
              transaction: tx,
            });
            if (conflict) {
              throw new ConflictException(conflict.reason);
            }

            const price = await this.pricing.calculatePrice({ court, startTime: startUtc, endTime: endUtc });
            const booking = await Booking.create(
              {
                bookingReference: this.generateReference(),
                userId: actor.id,
                courtId: court.id,
                startTime: startUtc,
                endTime: endUtc,
                durationMinutes,
                status: BOOKING_STATUS.HELD,
                holdExpiresAt: new Date(Date.now() + holdMinutes * 60_000),
                totalAmount: price.amount,
                currency: price.currency,
                source: BOOKING_SOURCE.CUSTOMER,
              },
              { transaction: tx },
            );

            if (idempotencyKey) {
              await BookingIdempotencyKey.create(
                { key: idempotencyKey, bookingId: booking.id, userId: actor.id },
                { transaction: tx },
              ).catch(() => undefined);
            }

            return booking;
          },
        ),
      ),
    ).then((booking) => {
      void this.events.emitAsync(EVENTS.BOOKING_HELD, { bookingId: booking.id });
      return this.loadSerialized(booking.id).then((serialized) => ({
        booking: serialized,
        holdMinutes,
      }));
    });
  }

  /** Admin/staff manual booking for an existing account, walk-in, or new customer. */
  async createAdminBooking(
    actor: BookingActor,
    dto: {
      courtId: string;
      date: string;
      time: string;
      durationMinutes: number;
      userId?: string | null;
      customerEmail?: string | null;
      customerName?: string | null;
      customerPhone?: string | null;
      paymentStatus?: 'PAID' | 'PENDING' | 'PROCESSING';
    },
  ): Promise<Booking> {
    const { startUtc, endUtc, court, durationMinutes } = await this.buildTimeWindow(dto);

    let customerId: string | null = null;
    if (dto.userId) {
      const user = await User.findByPk(dto.userId);
      if (!user) throw new NotFoundException('Customer account not found.');
      customerId = user.id;
    } else if (dto.customerEmail) {
      const [user, created] = await User.findOrCreate({
        where: { email: dto.customerEmail.toLowerCase() },
        defaults: {
          email: dto.customerEmail.toLowerCase(),
          passwordHash: this.generateReference() + '!Aa1',
          firstName: dto.customerName?.split(' ')[0] ?? 'Walk-in',
          lastName: dto.customerName?.split(' ').slice(1).join(' ') || 'Guest',
          phone: dto.customerPhone ?? null,
          role: 'CUSTOMER',
        },
      });
      void created;
      customerId = user.id;
    }

    return this.runExclusive(() => this.withRetry(() =>
      this.sequelize.transaction(
        { isolationLevel: Transaction.ISOLATION_LEVELS.SERIALIZABLE },
        async (tx) => {
          const conflict = await this.availability.findConflict(court.id, startUtc, endUtc, {
            transaction: tx,
          });
          if (conflict) {
            throw new ConflictException(conflict.reason);
          }
          const price = await this.pricing.calculatePrice({ court, startTime: startUtc, endTime: endUtc });

          const booking = await Booking.create(
            {
              bookingReference: this.generateReference(),
              userId: customerId,
              courtId: court.id,
              startTime: startUtc,
              endTime: endUtc,
              durationMinutes,
              status: BOOKING_STATUS.CONFIRMED,
              totalAmount: price.amount,
              currency: price.currency,
              source: BOOKING_SOURCE.STAFF,
            },
            { transaction: tx },
          );

          if (dto.paymentStatus) {
            await this.payment.createInternalPayment(
              booking.id,
              price.amount,
              price.currency,
              dto.paymentStatus,
              tx,
            );
          }

          return booking;
        },
      ),
    ),
    ).then((booking) => {
      void this.events.emitAsync(EVENTS.BOOKING_CONFIRMED, { bookingId: booking.id });
      return booking;
    });
  }

  /** Internal: mark a HELD booking CONFIRMED after verified provider payment. */
  async markConfirmedByPayment(paymentId: string): Promise<Booking> {
    const { Payment } = await import('../database/models/payment.model');
    const payment = await Payment.findByPk(paymentId);
    if (!payment) throw new NotFoundException('Payment not found.');
    const booking = await Booking.findByPk(payment.bookingId);
    if (!booking) throw new NotFoundException('Booking not found.');

    if (booking.status === BOOKING_STATUS.CONFIRMED) {
      return booking;
    }
    if (booking.status !== BOOKING_STATUS.HELD) {
      throw new BadRequestException(`Booking is ${booking.status.toLowerCase()} and cannot be confirmed.`);
    }
    if (booking.holdExpiresAt && booking.holdExpiresAt.getTime() < Date.now()) {
      throw new BadRequestException('The booking hold has expired. This slot may be booked by someone else.');
    }

    booking.status = BOOKING_STATUS.CONFIRMED;
    booking.holdExpiresAt = null;
    await booking.save();
    return booking;
  }

  /** Move HELD bookings to EXPIRED when their hold has elapsed (cron). */
  async expireStaleHolds(): Promise<number> {
    const outdated = await Booking.findAll({
      where: {
        status: BOOKING_STATUS.HELD,
        holdExpiresAt: { [Op.lt]: new Date() },
      },
    });
    for (const booking of outdated) {
      booking.status = BOOKING_STATUS.EXPIRED;
      await booking.save();
    }
    if (outdated.length) {
      for (const b of outdated) {
        void this.events.emitAsync(EVENTS.HOLD_EXPIRED, { bookingId: b.id });
      }
    }
    return outdated.length;
  }

  /** Release a hold immediately (used when payment fails). */
  async releaseHold(bookingId: string): Promise<void> {
    const booking = await Booking.findByPk(bookingId);
    if (booking && booking.status === BOOKING_STATUS.HELD) {
      booking.status = BOOKING_STATUS.EXPIRED;
      await booking.save();
      void this.events.emitAsync(EVENTS.HOLD_EXPIRED, { bookingId });
    }
  }

  /** Mark past CONFIRMED bookings COMPLETED (cron). */
  async completePastBookings(): Promise<number> {
    const due = await Booking.findAll({
      where: { status: BOOKING_STATUS.CONFIRMED, endTime: { [Op.lt]: new Date() } },
    });
    for (const booking of due) {
      booking.status = BOOKING_STATUS.COMPLETED;
      await booking.save();
    }
    return due.length;
  }

  async cancelBooking(
    actor: BookingActor,
    bookingId: string,
    reason?: string,
  ): Promise<Booking> {
    const booking = await Booking.findByPk(bookingId, { include: [{ association: 'payment' }] });
    if (!booking) throw new NotFoundException('Booking not found.');
    this.assertCanManage(actor, booking);

    if (
      booking.status === BOOKING_STATUS.CANCELLED ||
      booking.status === BOOKING_STATUS.EXPIRED ||
      booking.status === BOOKING_STATUS.REFUNDED
    ) {
      return booking;
    }

    const policy = await this.cancellationPolicy.evaluate(booking);
    if (!policy.allowed) {
      throw new BadRequestException(
        `This booking can no longer be cancelled free of charge (${policy.message}).`,
      );
    }

    const payment = booking.get('payment') as { status?: string; id?: string } | null;

    await this.sequelize.transaction(async (tx) => {
      booking.status = BOOKING_STATUS.CANCELLED;
      booking.cancelledAt = new Date();
      booking.cancellationReason = reason?.slice(0, 500) ?? null;
      await booking.save({ transaction: tx });

      if (payment && payment.status === PAYMENT_STATUS.PAID) {
        await this.payment.refundForBooking(booking.id, tx);
      }
    });

    void this.events.emitAsync(EVENTS.BOOKING_CANCELLED, {
      bookingId: booking.id,
      refundIssued: Boolean(payment && payment.status === PAYMENT_STATUS.PAID),
    });

    return this.loadSerialized(booking.id);
  }

  async rescheduleBooking(
    actor: BookingActor,
    bookingId: string,
    dto: { date: string; time: string; durationMinutes?: number },
  ): Promise<Booking> {
    const booking = await Booking.findByPk(bookingId);
    if (!booking) throw new NotFoundException('Booking not found.');
    this.assertCanManage(actor, booking);

    if (booking.status !== BOOKING_STATUS.CONFIRMED) {
      throw new BadRequestException(
        `Only confirmed bookings can be rescheduled (current status: ${booking.status.toLowerCase()}).`,
      );
    }

    const { startUtc, endUtc, court, durationMinutes } = await this.buildTimeWindow({
      courtId: booking.courtId,
      date: dto.date,
      time: dto.time,
      durationMinutes: dto.durationMinutes ?? booking.durationMinutes,
    });

    return this.runExclusive(() =>
      this.withRetry(() =>
        this.sequelize.transaction(
          { isolationLevel: Transaction.ISOLATION_LEVELS.SERIALIZABLE },
          async (tx) => {
            const conflict = await this.availability.findConflict(
              court.id,
              startUtc,
              endUtc,
              { transaction: tx, excludeBookingId: booking.id },
            );
            if (conflict) {
              throw new ConflictException(conflict.reason);
            }

            const price = await this.pricing.calculatePrice({ court, startTime: startUtc, endTime: endUtc });

            booking.startTime = startUtc;
            booking.endTime = endUtc;
            booking.durationMinutes = durationMinutes;
            booking.totalAmount = price.amount;
            booking.currency = price.currency;
            await booking.save({ transaction: tx });

            const { Payment } = await import('../database/models/payment.model');
            await Payment.update(
              { amount: price.amount, currency: price.currency },
              { where: { bookingId: booking.id }, transaction: tx },
            );

            return booking;
          },
        ),
      ),
    ).then(async (updated) => {
      void this.events.emitAsync(EVENTS.BOOKING_RESCHEDULED, { bookingId: updated.id });
      return this.loadSerialized(updated.id);
    });
  }

  async getBooking(actor: BookingActor, bookingId: string): Promise<Booking> {
    const booking = await this.loadSerialized(bookingId);
    this.assertCanManage(actor, booking);
    return booking;
  }

  async listForCustomer(userId: string, scope: 'upcoming' | 'past' | 'all' = 'all') {
    const now = new Date();
    const where: Record<string | symbol, unknown> = { userId };
    if (scope === 'upcoming') {
      where.status = { [Op.in]: [
        BOOKING_STATUS.HELD,
        BOOKING_STATUS.PENDING,
        BOOKING_STATUS.CONFIRMED,
      ] };
      where.startTime = { [Op.gte]: now };
    } else if (scope === 'past') {
      where[Op.or] = [
        { status: { [Op.in]: [BOOKING_STATUS.COMPLETED, BOOKING_STATUS.CANCELLED, BOOKING_STATUS.EXPIRED, BOOKING_STATUS.REFUNDED] } },
        { startTime: { [Op.lt]: now } },
      ];
    }
    const bookings = await Booking.findAll({
      where,
      include: [{ association: 'court' }, { association: 'payment' }],
      order: [['startTime', 'DESC']],
      limit: 100,
    });
    return bookings.map((b) => this.serialize(b));
  }

  async listAll(
    actor: BookingActor,
    filters: { status?: string; from?: string; to?: string; courtId?: string; search?: string },
    pagination: { page: number; pageSize: number; offset: number },
  ) {
    const where: Record<string | symbol, unknown> = {};
    if (filters.status) where.status = filters.status;
    if (filters.courtId) where.courtId = filters.courtId;
    if (filters.from && filters.to) {
      where.startTime = { [Op.between]: [new Date(filters.from), new Date(filters.to)] };
    } else if (filters.from) {
      where.startTime = { [Op.gte]: new Date(filters.from) };
    } else if (filters.to) {
      where.startTime = { [Op.lte]: new Date(filters.to) };
    }

    const include: unknown[] = [{ association: 'court' }, { association: 'payment' }];
    if (filters.search) {
      include.push({ association: 'customer', required: false });
      where[Op.or] = [
        { '$customer.firstName$': { [Op.like]: `%${filters.search}%` } },
        { '$customer.lastName$': { [Op.like]: `%${filters.search}%` } },
        { '$customer.email$': { [Op.like]: `%${filters.search}%` } },
        { bookingReference: { [Op.like]: `%${filters.search.toUpperCase()}%` } },
      ];
    }

    const { count, rows } = await Booking.findAndCountAll({
      where,
      include: include as never[],
      order: [['startTime', 'DESC']],
      limit: pagination.pageSize,
      offset: pagination.offset,
    });

    return {
      items: rows.map((b) => this.serialize(b)),
      total: count,
      page: pagination.page,
      pageSize: pagination.pageSize,
      totalPages: Math.ceil(count / pagination.pageSize),
    };
  }

  // ── internees ────────────────────────────────────────────────────────────

  private async buildTimeWindow(dto: { courtId: string; date: string; time: string; durationMinutes: number }) {
    const court = await Court.findByPk(dto.courtId);
    if (!court) throw new NotFoundException('Court not found.');

    const settings = await this.settings.getSettings();
    const durationMinutes = Number(dto.durationMinutes);
    if (
      !Number.isInteger(durationMinutes) ||
      durationMinutes < settings.minBookingMinutes ||
      durationMinutes > settings.maxBookingMinutes ||
      durationMinutes % settings.slotIntervalMinutes !== 0
    ) {
      throw new BadRequestException(
        `Duration must be ${settings.minBookingMinutes}–${settings.maxBookingMinutes} minutes, in ${settings.slotIntervalMinutes}-minute steps.`,
      );
    }

    const timeMinutes = parseTimeToMinutes(dto.time);
    const open = parseTimeToMinutes(settings.operatingHours.openTime);
    const close = parseTimeToMinutes(settings.operatingHours.closeTime);
    if (timeMinutes < open || timeMinutes + durationMinutes > close) {
      throw new BadRequestException(
        `Courts are open ${settings.operatingHours.openTime}–${settings.operatingHours.closeTime}.`,
      );
    }

    const startUtc = await this.time.localDateToUtc(dto.date, dto.time);
    if (startUtc.getTime() <= Date.now() + 5 * 60_000) {
      throw new BadRequestException('Bookings must start at least 5 minutes from now.');
    }

    return {
      court,
      startUtc,
      endUtc: new Date(startUtc.getTime() + durationMinutes * 60_000),
      durationMinutes,
    };
  }

  private assertCanManage(actor: BookingActor, booking: Booking): void {
    const isStaff = actor.role === 'SUPER_ADMIN' || actor.role === 'STAFF';
    if (!isStaff && booking.userId !== actor.id) {
      throw new NotFoundException('Booking not found.');
    }
  }

  private async loadSerialized(bookingId: string): Promise<Booking> {
    const booking = await Booking.findByPk(bookingId, {
      include: [{ association: 'court' }, { association: 'payment' }, { association: 'customer' }],
    });
    if (!booking) throw new NotFoundException('Booking not found.');
    return booking;
  }

  public serialize(booking: Booking): Record<string, unknown> {
    const json = booking.toJson();
    const court = booking.get('court') as Court | null;
    const payment = booking.get('payment') as { status?: string; id?: string } | null;
    const customer = booking.get('customer') as User | null;
    return {
      ...json,
      court: court ? court.toJson() : null,
      payment: payment ? { id: payment.id, status: payment.status } : null,
      customer: customer
        ? { id: customer.id, firstName: customer.firstName, lastName: customer.lastName, email: customer.email }
        : null,
    };
  }

  private generateReference(): string {
    const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 6; i++) {
      out += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    return `APX-${out}`;
  }

  private async withRetry<T>(fn: () => Promise<T>): Promise<T> {
    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        return await fn();
      } catch (err) {
        const message = (err as Error).message ?? '';
        const isBusy =
          message.includes('SQLITE_BUSY') ||
          message.includes('database is locked') ||
          message.includes('could not serialize') ||
          message.includes('SerializationFailure');
        if (!isBusy || attempt === MAX_RETRIES - 1) {
          throw err;
        }
        await new Promise((r) => setTimeout(r, 50 * (attempt + 1)));
      }
    }
    throw new Error('Retry budget exhausted.');
  }
}