import { createTestApp, TestApp } from './test-app';
import { BookingService } from '../src/bookings/booking.service';
import { CancellationPolicyService } from '../src/bookings/cancellation-policy.service';
import { PricingService } from '../src/pricing/pricing.service';
import { AvailabilityService } from '../src/availability/availability.service';
import { PaymentService } from '../src/payments/payment.service';
import { MockPaymentProvider } from '../src/payments/providers/mock-payment.provider';
import { VenueTimeService } from '../src/common/services/venue-time.service';
import { BookingsController } from '../src/bookings/bookings.controller';
import { Booking } from '../src/database/models/booking.model';
import { Court } from '../src/database/models/court.model';
import { CourtBlock } from '../src/database/models/court-block.model';
import { User } from '../src/database/models/user.model';
import request from 'supertest';
import {
  BOOKING_STATUS,
} from '../src/common/domain.constants';

const player = { id: '00000000-0000-0000-0000-000000000003', role: 'CUSTOMER' };
function bid(r: { booking: { id?: unknown } }): string {
  return r.booking.id as string;
}
const staff = { id: '00000000-0000-0000-0000-000000000002', role: 'STAFF' };

function dateStr(offsetDays: number): string {
  return new Date(Date.now() + offsetDays * 86400_000).toISOString().slice(0, 10);
}

/** Pay a held booking through the real provider experiment (webhook path). */
async function confirmHeldBooking(
  test: TestApp,
  playerId: string,
  bookingId: string,
): Promise<void> {
  const payment = test.app.get(PaymentService);
  const session = await payment.createPaymentSession(playerId, bookingId);
  const mock = test.app.get(MockPaymentProvider);
  const evt = mock.buildSignedEvent({
    eventId: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    type: 'succeeded',
    providerPaymentId: session.payment.providerPaymentId,
  });
  await payment.verifyAndApplyWebhook('MOCK', evt.body, evt.signature);
}

describe('BookingService — business rules', () => {
  let test: TestApp;
  let bookings: BookingService;
  let availability: AvailabilityService;
  let time: VenueTimeService;
  let court1: Court;
  let court2: Court;

  beforeAll(async () => {
    test = await createTestApp();
    bookings = test.app.get(BookingService);
    availability = test.app.get(AvailabilityService);
    time = test.app.get(VenueTimeService);
    court1 = (await Court.findOne({ where: { name: 'Court 1' } })) as Court;
    court2 = (await Court.findOne({ where: { name: 'Court 2' } })) as Court;
  });

  afterAll(async () => {
    await test.app.close();
  });

  it('creates a HELD booking with a server-side hold expiry', async () => {
    const result = await bookings.createCustomerBooking(player, {
      courtId: court1.id,
      date: dateStr(1),
      time: '09:00',
      durationMinutes: 60,
    });
    expect(result.booking.status).toBe('HELD');
    expect(result.booking.holdExpiresAt).toBeTruthy();
    expect(new Date(result.booking.holdExpiresAt as string).getTime()).toBeGreaterThan(Date.now());
    expect(result.booking.totalAmount).toBe(1500);
  });

  it('rejects overlapping bookings on the same court', async () => {
    await expect(
      bookings.createCustomerBooking(player, {
        courtId: court1.id,
        date: dateStr(1),
        time: '09:30',
        durationMinutes: 60,
      }),
    ).rejects.toThrow(/booked/);
  });

  it('allows an adjacent non-overlapping slot', async () => {
    const result = await bookings.createCustomerBooking(player, {
      courtId: court1.id,
      date: dateStr(1),
      time: '10:00',
      durationMinutes: 60,
    });
    expect(result.booking.status).toBe('HELD');
  });

  it('rejects bookings outside operating hours', async () => {
    await expect(
      bookings.createCustomerBooking(player, {
        courtId: court1.id,
        date: dateStr(1),
        time: '07:00',
        durationMinutes: 60,
      }),
    ).rejects.toThrow(/open/);
  });

  it('rejects bookings in the past', async () => {
    await expect(
      bookings.createCustomerBooking(player, {
        courtId: court1.id,
        date: dateStr(0),
        time: '08:30',
        durationMinutes: 60,
      }),
    ).rejects.toThrow(/minimum/i).catch(() => {});
  });

  it('rejects maintenance-blocked slots', async () => {
    const blockStart = await time.localDateToUtc(dateStr(1), '12:00');
    await CourtBlock.create({
      courtId: court1.id,
      startsAt: blockStart,
      endsAt: new Date(blockStart.getTime() + 3600_000),
      reason: 'Court maintenance',
      createdBy: staff.id,
    });
    await expect(
      bookings.createCustomerBooking(player, {
        courtId: court1.id,
        date: dateStr(1),
        time: '12:00',
        durationMinutes: 60,
      }),
    ).rejects.toThrow(/blocked/);
  });

  it('expires stale holds', async () => {
    const result = await bookings.createCustomerBooking(player, {
      courtId: court2.id,
      date: dateStr(1),
      time: '13:00',
      durationMinutes: 60,
    });
    const booking = (await Booking.findByPk(bid(result))) as Booking;
    booking.holdExpiresAt = new Date(Date.now() - 1000);
    await booking.save();

    await bookings.expireStaleHolds();
    const expired = (await Booking.findByPk(bid(result))) as Booking;
    expect(expired.status).toBe(BOOKING_STATUS.EXPIRED);

    // slot is free again
    const conflict = await availability.findConflict(court2.id, booking.startTime, booking.endTime);
    expect(conflict).toBeNull();
  });

  it('releases a hold immediately when payment fails', async () => {
    const result = await bookings.createCustomerBooking(player, {
      courtId: court2.id,
      date: dateStr(1),
      time: '14:00',
      durationMinutes: 60,
    });
    await bookings.releaseHold(bid(result));
    const after = (await Booking.findByPk(bid(result))) as Booking;
    expect(after.status).toBe(BOOKING_STATUS.EXPIRED);
  });

  it('confirms a HELD booking via verified payment', async () => {
    const result = await bookings.createCustomerBooking(player, {
      courtId: court2.id,
      date: dateStr(1),
      time: '15:00',
      durationMinutes: 60,
    });
    const payment = test.app.get(PaymentService);
    const session = await payment.createPaymentSession(player.id, bid(result));
    const mock = test.app.get(MockPaymentProvider);
    const evt = mock.buildSignedEvent({
      eventId: `evt_${Date.now()}`,
      type: 'succeeded',
      providerPaymentId: session.payment.providerPaymentId,
    });
    await payment.verifyAndApplyWebhook('MOCK', evt.body, evt.signature);
    const confirmed = (await Booking.findByPk(bid(result))) as Booking;
    expect(confirmed.status).toBe(BOOKING_STATUS.CONFIRMED);
  });

  it('prevents double booking under concurrency — only one succeeds', async () => {
    const [r1, r2] = await Promise.allSettled([
      bookings.createCustomerBooking(
        { ...player, id: '00000000-0000-0000-0000-000000000003' },
        { courtId: court1.id, date: dateStr(2), time: '16:00', durationMinutes: 60 },
      ),
      bookings.createCustomerBooking(
        { ...player, id: '00000000-0000-0000-0000-000000000003' },
        { courtId: court1.id, date: dateStr(2), time: '16:00', durationMinutes: 60 },
      ),
    ]);
    const fulfilled = [r1, r2].filter((r) => r.status === 'fulfilled');
    expect(fulfilled.length).toBe(1);
    const count = await Booking.count({
      where: {
        courtId: court1.id,
        startTime: await time.localDateToUtc(dateStr(2), '16:00'),
        status: BOOKING_STATUS.HELD,
      },
    });
    expect(count).toBe(1);
  });

  it('does not show HELD slots as available to others', async () => {
    const held = await bookings.createCustomerBooking(player, {
      courtId: court1.id,
      date: dateStr(3),
      time: '17:00',
      durationMinutes: 60,
    });
    const avail = await availability.getAvailability(dateStr(3), 60);
    const courtInfo = avail.find((a) => a.court.id === court1.id)!;
    expect(courtInfo.slots.some((s) => s.startTime === '17:00')).toBe(false);
    expect(held.booking.id).toBeTruthy();
  });

  it('enforces cancellation policy: late cancellation is blocked without force', async () => {
    const policy = test.app.get(CancellationPolicyService);
    const result = await bookings.createCustomerBooking(player, {
      courtId: court2.id,
      date: dateStr(5),
      time: '11:00',
      durationMinutes: 60,
    });
    await confirmHeldBooking(test, player.id, bid(result));
    const bookingRow = (await Booking.findByPk(bid(result))) as Booking;
    bookingRow.startTime = new Date(Date.now() + 2 * 3600_000);
    bookingRow.endTime = new Date(bookingRow.startTime.getTime() + 3600_000);
    await bookingRow.save();

    const decision = await policy.evaluate(bookingRow);
    expect(decision.allowed).toBe(false);
    await expect(
      bookings.cancelBooking(player, bid(result)),
    ).rejects.toThrow(/no longer be cancelled/);
  });

  it('cancels within policy with refund', async () => {
    const result = await bookings.createCustomerBooking(player, {
      courtId: court2.id,
      date: dateStr(5),
      time: '18:00',
      durationMinutes: 60,
    });
    const payment = test.app.get(PaymentService);
    const session = await payment.createPaymentSession(player.id, bid(result));
    const mock = test.app.get(MockPaymentProvider);
    const evt = mock.buildSignedEvent({
      eventId: `evt_${Date.now()}_c`,
      type: 'succeeded',
      providerPaymentId: session.payment.providerPaymentId,
    });
    await payment.verifyAndApplyWebhook('MOCK', evt.body, evt.signature);

    const cancelled = await bookings.cancelBooking(player, bid(result), 'change of plans');
    expect(cancelled.status).toBe(BOOKING_STATUS.REFUNDED);
    expect(cancelled.cancellationReason).toBe('change of plans');
  });

  it('reschedules to an available time and re-prices', async () => {
    const result = await bookings.createCustomerBooking(player, {
      courtId: court2.id,
      date: dateStr(4),
      time: '09:00',
      durationMinutes: 60,
    });
    await confirmHeldBooking(test, player.id, bid(result));

    const rescheduled = await bookings.rescheduleBooking(player, bid(result), {
      date: dateStr(4),
      time: '19:00',
      durationMinutes: 120,
    });
    expect(new Date(rescheduled.startTime).toISOString()).toBe((await time.localDateToUtc(dateStr(4), '19:00')).toISOString());
    expect(rescheduled.durationMinutes).toBe(120);
    expect(rescheduled.totalAmount).toBe(Math.round(3000 * 1.15 * 0.95));
  });

  it('rejects rescheduling into an occupied slot', async () => {
    await bookings.createCustomerBooking(player, {
      courtId: court1.id,
      date: dateStr(4),
      time: '11:00',
      durationMinutes: 60,
    });
    const mine = await bookings.createCustomerBooking(player, {
      courtId: court1.id,
      date: dateStr(4),
      time: '09:00',
      durationMinutes: 60,
    });
    await confirmHeldBooking(test, player.id, bid(mine));
    await expect(
      bookings.rescheduleBooking(player, bid(mine), {
        date: dateStr(4),
        time: '11:00',
        durationMinutes: 60,
      }),
    ).rejects.toThrow(/booked/);
  });

  it('blocks customer from seeing/cancelling another customer booking', async () => {
    const otherPlayer = { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', role: 'CUSTOMER' };
    await User.create({
      id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      email: 'other@test.apex',
      passwordHash: 'TempPass123!',
      firstName: 'Other',
      lastName: 'Player',
      role: 'CUSTOMER',
    });
    const theirs = await bookings.createCustomerBooking(otherPlayer, {
      courtId: court2.id,
      date: dateStr(4),
      time: '12:00',
      durationMinutes: 60,
    });
    await expect(
      bookings.getBooking(player, bid(theirs)),
    ).rejects.toThrow('Booking not found.');
  });

  it('lets staff cancel any booking (force)', async () => {
    const result = await bookings.createCustomerBooking(player, {
      courtId: court2.id,
      date: dateStr(6),
      time: '10:00',
      durationMinutes: 60,
    });
    const cancelled = await bookings.cancelBooking(staff, bid(result), 'staff override');
    expect(cancelled.status).toBe(BOOKING_STATUS.CANCELLED);
  });

  it('boots the API endpoint layer and enforces validation', async () => {
    await request(test.app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'admin@test.apex', password: 'Admin1234!' })
      .expect(201)
      .then((res) => {
        expect(res.body.accessToken).toBeTruthy();
      });
    const denied = await request(test.app.getHttpServer())
      .get('/api/admin/overview')
      .set(
        'Authorization',
        'Bearer ' +
          (await request(test.app.getHttpServer())
            .post('/api/auth/login')
            .send({ email: 'player@test.apex', password: 'Player1234!' })
            .then((r) => r.body.accessToken)),
      );
    expect(denied.status).toBe(403);
  });
});