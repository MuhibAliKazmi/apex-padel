export const EVENTS = {
  BOOKING_CONFIRMED: 'booking.confirmed',
  BOOKING_CANCELLED: 'booking.cancelled',
  BOOKING_RESCHEDULED: 'booking.rescheduled',
  BOOKING_HELD: 'booking.held',
  HOLD_EXPIRED: 'booking.hold-expired',
  PAYMENT_RECEIPT: 'payment.receipt',
  PAYMENT_REFUNDED: 'payment.refunded',
  EMAIL_VERIFICATION: 'auth.email-verification',
  PASSWORD_RESET: 'auth.password-reset',
  PASSWORD_RESET_CONFIRMED: 'auth.password-reset-confirmed',
  BOOKING_REMINDER_DUE: 'booking.reminder',
  COURT_BLOCKED: 'court.blocked',
  PAYMENT_PAID: 'payment.paid',
  PAYMENT_FAILED: 'payment.failed',
} as const;

export type EventName = (typeof EVENTS)[keyof typeof EVENTS];

export interface EventPayload {
  [EVENTS.BOOKING_CONFIRMED]: { bookingId: string };
  [EVENTS.BOOKING_CANCELLED]: { bookingId: string; refundIssued: boolean };
  [EVENTS.BOOKING_RESCHEDULED]: { bookingId: string };
  [EVENTS.BOOKING_HELD]: { bookingId: string };
  [EVENTS.HOLD_EXPIRED]: { bookingId: string };
  [EVENTS.PAYMENT_RECEIPT]: { bookingId: string; paymentId: string };
  [EVENTS.PAYMENT_REFUNDED]: { bookingId: string; refundAmount: number };
  [EVENTS.EMAIL_VERIFICATION]: { userId: string; token: string };
  [EVENTS.PASSWORD_RESET]: { userId: string; resetToken: string };
  [EVENTS.PASSWORD_RESET_CONFIRMED]: { userId: string };
  [EVENTS.BOOKING_REMINDER_DUE]: { bookingId: string };
  [EVENTS.COURT_BLOCKED]: { courtId: string; reason: string };
  [EVENTS.PAYMENT_PAID]: { bookingId: string; paymentId: string };
  [EVENTS.PAYMENT_FAILED]: { bookingId: string };
}