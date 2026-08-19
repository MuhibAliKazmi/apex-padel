export type Role = 'CUSTOMER' | 'STAFF' | 'SUPER_ADMIN';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: Role;
  emailVerifiedAt: string | null;
  isActive: boolean;
}

export interface AuthPair {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
}

export interface LoginResponse extends AuthPair {
  user: User;
}

export interface Court {
  id: string;
  name: string;
  courtNo: number;
  status: 'AVAILABLE' | 'MAINTENANCE';
  priceMultiplier: number;
  description: string | null;
  type: string | null;
  imageUrl: string | null;
  features: string[];
  sortOrder: number;
}

export interface PriceRule {
  id: string;
  name: string;
  ruleType: 'BASE_RATE' | 'TIME_OF_DAY' | 'DAY_OF_WEEK' | 'DURATION' | 'COURT_MULTIPLIER';
  multiplier: number;
  startTime: string | null;
  endTime: string | null;
  daysOfWeek: number[] | null;
  minDurationMinutes: number | null;
  maxDurationMinutes: number | null;
  courtId: string | null;
  priority: number;
  active: boolean;
}

export interface AvailabilitySlot {
  startTime: string;
  endTime: string;
  startUtc: string;
  endUtc: string;
  price: number;
  currency: string;
}

export interface CourtAvailability {
  court: Court;
  slots: AvailabilitySlot[];
  blocked: boolean;
}

export type BookingStatus =
  | 'HELD'
  | 'CONFIRMED'
  | 'PENDING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REFUNDED'
  | 'NO_SHOW';

export interface Booking {
  id: string;
  bookingReference: string;
  userId: string | null;
  courtId: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  status: BookingStatus;
  holdExpiresAt: string | null;
  totalAmount: number;
  currency: string;
  source: 'WALK_IN' | 'ONLINE';
  cancellationReason: string | null;
  cancelledAt: string | null;
  rescheduledFromId: string | null;
  createdAt: string;
  updatedAt: string;
  court?: Court;
  customer?: { firstName: string; lastName: string; email: string; phone: string | null };
}

export interface PaymentSession {
  paymentId: string;
  provider: 'MOCK' | 'STRIPE';
  providerPaymentId: string;
  status: string;
  amount: number;
  currency: string;
}

export type BookingStatusSummary = {
  upcoming: number;
  today: number;
  completed: number;
  cancelled: number;
  revenueToday: number;
};

export interface Settings {
  operatingHours: { openTime: string; closeTime: string };
  slotIntervalMinutes: number;
  minBookingMinutes: number;
  maxBookingMinutes: number;
  holdDurationMinutes: number;
  currency: string;
  cancellationPolicy: { hoursBeforeStart: number; refundPercent: number; noShowRefundPercent: number };
  venueTimezone: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ReportRow {
  date?: string;
  label?: string;
  value: number;
}

export interface CustomerAdmin {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
  createdAt: string;
  bookingCount?: number;
  totalSpent?: number;
  lastBookingAt?: string | null;
}