import type {
  AuthPair,
  Booking,
  Court,
  CourtAvailability,
  CustomerAdmin,
  LoginResponse,
  Paginated,
  PaymentSession,
  PriceRule,
  Settings,
  User,
} from './types';

const API_BASE = '/api';

let accessToken: string | null = localStorage.getItem('apex.access');
let refreshToken: string | null = localStorage.getItem('apex.refresh');
let authListeners: Array<(user: User | null) => void> = [];

export function getAccessToken() {
  return accessToken;
}

export function getRefreshToken() {
  return refreshToken;
}

export function setTokens(pair: AuthPair) {
  accessToken = pair.accessToken;
  refreshToken = pair.refreshToken;
  localStorage.setItem('apex.access', pair.accessToken);
  localStorage.setItem('apex.refresh', pair.refreshToken);
}

export function clearTokens() {
  accessToken = null;
  refreshToken = null;
  localStorage.removeItem('apex.access');
  localStorage.removeItem('apex.refresh');
}

export function onAuthChange(fn: (user: User | null) => void) {
  authListeners.push(fn);
  return () => {
    authListeners = authListeners.filter((f) => f !== fn);
  };
}

function notifyAuth(user: User | null) {
  authListeners.forEach((fn) => fn(user));
}

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json');
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });

  if (res.status === 401 && retry && refreshToken) {
    const refreshed = await tryRefresh();
    if (refreshed) return request<T>(path, init, false);
    clearTokens();
    notifyAuth(null);
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    let code: string | undefined;
    try {
      const body = (await res.json()) as { message?: string | string[]; code?: string };
      if (Array.isArray(body.message)) message = body.message.join(', ');
      else if (body.message) message = body.message;
      code = body.code;
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(message, res.status, code);
  }
  return res.json() as Promise<T>;
}

async function tryRefresh(): Promise<boolean> {
  if (!refreshToken) return false;
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return false;
    const pair = (await res.json()) as AuthPair;
    setTokens(pair);
    return true;
  } catch {
    return false;
  }
}

async function currentUser(): Promise<User | null> {
  if (!accessToken) return null;
  try {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      if (res.status === 401 && (await tryRefresh())) return currentUser();
      return null;
    }
    return (await res.json()) as User;
  } catch {
    return null;
  }
}

async function login(email: string, password: string): Promise<LoginResponse> {
  const res = await request<LoginResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }, false);
  setTokens(res);
  notifyAuth(res.user);
  return res;
}

async function register(payload: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}): Promise<LoginResponse> {
  const res = await request<LoginResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  }, false);
  setTokens(res);
  notifyAuth(res.user);
  return res;
}

async function logout(): Promise<void> {
  const rt = refreshToken;
  clearTokens();
  notifyAuth(null);
  try {
    await request('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken: rt }) }, false);
  } catch {
    /* best-effort */
  }
}

export const api = {
  auth: {
    currentUser,
    login,
    register,
    logout,
    changePassword: (payload: { currentPassword: string; newPassword: string }) =>
      request('/auth/change-password', { method: 'POST', body: JSON.stringify(payload) }),
  },
  courts: {
    list: () => request<Court[]>('/courts'),
  },
  availability: {
    get: (date: string, durationMinutes: number, courtId?: string) =>
      request<CourtAvailability[]>(
        `/availability?date=${date}&durationMinutes=${durationMinutes}${courtId ? `&courtId=${courtId}` : ''}`,
      ),
  },
  pricing: {
    overview: () =>
      request<{
        currency: string;
        minBookingMinutes: number;
        maxBookingMinutes: number;
        rules: Array<{ name: string; type: PriceRule['ruleType']; multiplier: number }>;
        hasBaseRate: boolean;
      }>('/pricing/overview'),
    rules: () => request<PriceRule[]>('/pricing/rules'),
    createRule: (payload: Partial<PriceRule>) =>
      request<PriceRule>('/pricing/rules', { method: 'POST', body: JSON.stringify(payload) }),
    updateRule: (id: string, payload: Partial<PriceRule>) =>
      request<PriceRule>(`/pricing/rules/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
    deleteRule: (id: string) => request<void>(`/pricing/rules/${id}`, { method: 'DELETE' }),
  },
  venue: {
    info: () =>
      request<{
        name: string;
        tagline: string;
        phone: string;
        email: string;
        address: string;
        timezone: string;
        operatingHours: { openTime: string; closeTime: string };
      }>('/venue'),
  },
  bookings: {
    create: (payload: { courtId: string; date: string; time: string; durationMinutes: number }, idempotencyKey: string) =>
      request<{ booking: Booking }>('/bookings', {
        method: 'POST',
        body: JSON.stringify(payload),
        headers: { 'Idempotency-Key': idempotencyKey },
      }),
    mine: (scope?: 'upcoming' | 'past' | 'all') =>
      request<Booking[]>(`/bookings/mine${scope ? `?scope=${scope}` : ''}`),
    get: (id: string) => request<Booking>(`/bookings/${id}`),
    cancel: (id: string, reason?: string) =>
      request<Booking>(`/bookings/${id}/cancel`, { method: 'POST', body: JSON.stringify({ reason }) }),
    reschedule: (id: string, payload: { date: string; time: string; durationMinutes?: number }) =>
      request<Booking>(`/bookings/${id}/reschedule`, { method: 'POST', body: JSON.stringify(payload) }),
  },
  payments: {
    session: (bookingId: string) => request<PaymentSession>(`/payments/${bookingId}/session`, { method: 'POST' }),
    mockConfirm: (providerPaymentId: string) =>
      request<{ payment: PaymentSession }>('/payments/mock/confirm', {
        method: 'POST',
        body: JSON.stringify({ providerPaymentId }),
      }),
  },
  admin: {
    overview: () =>
      request<{
        date: string;
        currency: string;
        revenueToday: number;
        bookingsToday: number;
        confirmedToday: number;
        heldToday: number;
        cancelledToday: number;
        paymentIssues: { failedToday: number };
        unavailableCourts: number;
        occupancy: Array<{ courtId: string; courtName: string; status: string; until: string | null }>;
        upcomingBookings: Array<{ id: string; bookingReference: string; startTime: string; courtName: string }>;
        venue: { openTime: string; closeTime: string; timezone: string };
      }>('/admin/overview'),
    courts: () =>
      request<{ courts: Court[]; blocks: Array<{ id: string; courtId: string; reason: string | null; startsAt: string; endsAt: string }> }>(
        '/admin/courts',
      ),
    updateCourt: (id: string, payload: Partial<Court>) =>
      request<{ court: Court }>(`/admin/courts/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
    blockCourt: (payload: { courtId: string; startDate: string; endDate: string; startTime: string; endTime: string; reason?: string }) =>
      request<{ blocked: number }>(`/admin/courts/${payload.courtId}/block`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    unblock: (id: string) => request<unknown>(`/admin/blocks/${id}`, { method: 'DELETE' }),
    customers: (page = 1, pageSize = 20) =>
      request<Paginated<CustomerAdmin>>(`/admin/customers?page=${page}&pageSize=${pageSize}`),
    customer: (id: string) => request<CustomerAdmin>(`/admin/customers/${id}`),
    updateCustomer: (id: string, payload: { isActive?: boolean; role?: string; phone?: string }) =>
      request<CustomerAdmin>(`/admin/customers/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
    settings: () => request<{ settings: Settings }>('/admin/settings'),
    updateSettings: (payload: Partial<Settings>) =>
      request<{ settings: Settings }>('/admin/settings', { method: 'PATCH', body: JSON.stringify(payload) }),
    auditLog: (page = 1, pageSize = 20) =>
      request<Paginated<{ id: string; action: string; actorId: string | null; actorRole: string | null; targetType: string | null; targetId: string | null; createdAt: string }>>(
        `/admin/audit-log?page=${page}&pageSize=${pageSize}`,
      ),
    schedule: (date: string) =>
      request<{ date: string; courts: Array<{ court: Court; bookings: Array<Booking & { customerName?: string | null }>; blocks: Array<{ id: string; reason: string | null; startsAt: string; endsAt: string }> }> }>(
        `/admin/schedule?date=${date}`,
      ),
    bookings: (params: Record<string, string> = {}) => {
      const q = new URLSearchParams(params).toString();
      return request<Paginated<Booking>>(`/bookings${q ? `?${q}` : ''}`);
    },
    createBooking: (payload: Record<string, unknown>) =>
      request<Booking>('/admin/bookings', { method: 'POST', body: JSON.stringify(payload) }),
  },
  reports: {
    revenue: () =>
      request<{ today: number; week: number; month: number; byDay: Array<{ label: string; amount: number }> }>('/reports/revenue'),
    bookings: () =>
      request<{ total: number; byStatus: Record<string, number>; today: number }>('/reports/bookings'),
    utilization: (start: string, end: string) =>
      request<Array<{ courtId: string; courtName: string; bookedMinutes: number; availableMinutes: number; utilizationPercent: number }>>(
        `/reports/utilization?start=${start}&end=${end}`,
      ),
    popularSlots: (days?: number) =>
      request<Array<{ hour: string; bookings: number }>>(`/reports/popular-slots${days ? `?days=${days}` : ''}`),
    paymentIssues: () =>
      request<Array<{ id: string; providerPaymentId: string; status: string; amount: number; currency: string; bookingReference: string | null; updatedAt: string }>>(
        '/reports/payment-issues',
      ),
  },
};

export function fmtMoney(amount: number, currency = 'PKR'): string {
  return `${amount.toLocaleString('en-PK')} ${currency}`;
}

export function fmtDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function fmtTime24(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: true });
}

export function todayLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function statusColor(status: string): string {
  switch (status) {
    case 'CONFIRMED':
      return 'text-emerald-500';
    case 'HELD':
      return 'text-amber-500';
    case 'COMPLETED':
      return 'text-sky-500';
    case 'CANCELLED':
    case 'NO_SHOW':
      return 'text-rose-500';
    case 'REFUNDED':
      return 'text-violet-400';
    default:
      return 'text-slate-400';
  }
}

export function statusLabel(status: string): string {
  return status.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
}