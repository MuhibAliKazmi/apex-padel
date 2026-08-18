import { User } from './user.model';
import { Court } from './court.model';
import { Booking } from './booking.model';
import { Payment } from './payment.model';
import { CourtBlock } from './court-block.model';
import { PriceRule } from './price-rule.model';
import { Setting } from './setting.model';
import { RefreshToken } from './refresh-token.model';
import { AuditLog } from './audit-log.model';
import { Notification } from './notification.model';
import { BookingIdempotencyKey } from './booking-idempotency-key.model';
import { defineAssociations } from './associations';

export const MODELS = [
  User,
  Court,
  Booking,
  Payment,
  CourtBlock,
  PriceRule,
  Setting,
  RefreshToken,
  AuditLog,
  Notification,
  BookingIdempotencyKey,
];

export { defineAssociations };

export {
  User,
  Court,
  Booking,
  Payment,
  CourtBlock,
  PriceRule,
  Setting,
  RefreshToken,
  AuditLog,
  Notification,
  BookingIdempotencyKey,
};