<div align="center">

# 🎾 Apex Padel

**Court booking platform for a modern padel club — four courts, real-time availability, zero double-bookings.**

NestJS + Sequelize backend · React + Tailwind frontend

[TypeScript](https://www.typescriptlang.org/) · [NestJS](https://nestjs.com/) · [Sequelize](https://sequelize.org/) · [React](https://react.dev/) · [Vite](https://vite.dev/) · [Tailwind CSS](https://tailwindcss.com/) · [Jest](https://jestjs.io/)

</div>

---

## What it does

Apex Padel is a full end-to-end padel venue booking system. Customers see **live availability** for four courts (kept in sync server-side), create bookings that are **held** for a short payment window, and get **instant confirmation** through a verified payment webhook. Staff and super-admins run the club from a dedicated panel: daily schedule, walk-in bookings, maintenance blocks, customer management, pricing rules, and revenue reports.

### Features

| Area | Capabilities |
| --- | --- |
| **Booking** | Keyed holds with server-side expiry, idempotent creation, 409 conflict detection on overlap, cancel/reschedule with policy + auto-refund |
| **Availability** | Slot grid per court (08:00–23:00 venue time), hides held/confirmed/broken ranges, maintenance blocks |
| **Pricing** | Authoritative server-side pricing — base rate × time-of-day × day-of-week × duration × court multipliers, all store-controlled |
| **Payments** | Provider abstraction (Mock + Stripe), payment sessions, HMAC-signed webhooks with event-id idempotency, internal/cash payments, refunds |
| **Concurrency** | Booking mutations run under a process-wide mutex + `SERIALIZABLE` transactions with in-transaction conflict re-checks — parallel requests can never double-book a slot |
| **Auth & RBAC** | JWT access/refresh pairs, `CUSTOMER` / `STAFF` / `SUPER_ADMIN` roles, route guards, throttling, password change/reset |
| **Admin panel** | Live overview, per-court daily schedule, manual walk-in bookings, maintenance blocks, customers, settings, audit log, reports |
| **Operations** | Cron hold-expiry sweeper, event-driven transactional emails, UTC storage with venue-timezone (Asia/Karachi) conversion at the boundary, request-id error correlation |

## Tech stack

| Layer | Technology |
| --- | --- |
| Backend | NestJS 10, TypeScript, Sequelize 6 (`sequelize-typescript`), SQLite (dev) / Postgres (prod), JWT (`@nestjs/jwt`), class-validator |
| Frontend | React 18, Vite 6, TypeScript, Tailwind CSS v4, React Router 6, Lucide icons |
| Testing | Jest + supertest — service specs run against an in-memory SQLite DB using the real migrations, plus a full HTTP smoke suite |

## Getting started

### Prerequisites

- Node.js ≥ 20
- Git

### 1. Backend — API on `http://localhost:3000/api`

```bash
cd backend
npm install
cp .env.example .env        # set JWT secrets (dev defaults are fine locally)
npm run db:setup            # run migrations and seed: users, 4 courts, price rules, settings
npm run start:dev           # or: npm run build && node dist/main.js
```

Seed accounts:

| Role | Email | Password |
| --- | --- | --- |
| Customer | `player@apexpadel.example` | `ApexPlayer123!` |
| Staff | `staff@apexpadel.example` | `ApexStaff123!` |
| Super admin | `admin@apexpadel.example` | `ApexAdmin123!` |

### 2. Frontend — app on `http://localhost:5173`

```bash
cd frontend
npm install
npm run dev                 # Vite proxies /api to localhost:3000
```

Open http://localhost:5173, sign in with the seeded customer account, and book a court. The admin panel lives at `/admin` (use the staff or super-admin account).

## Testing

```bash
cd backend
npm test                    # service + API specs (25 tests: booking lifecycle,
                            #   concurrency, pricing rules, validation)
```

An HTTP-level smoke suite checks the full surface against a running API (auth, RBAC, availability, holds, idempotency, double-booking rejection, webhook payments, refunds, manual bookings, schedule, reports):

```bash
rm backend/data/apex-dev.sqlite     # fresh state required
cd backend && npm run db:setup && npm run build && node dist/main.js &
node /tmp/opencode/smoke.js
```

## Architecture highlights

- **The server is the source of truth.** Availability, conflicts and prices are computed server-side; the frontend only renders what the API returns. Prices are never accepted from the client.
- **Holds, not placeholders.** A booking occupies a slot as `HELD` until payment, expires automatically, and only turns `CONFIRMED` through the payment pipeline. Availability never leaks held slots to other players.
- **Idempotency everywhere.** Booking creation (client `Idempotency-Key`), payment sessions, and webhook events (`providerEventId`) are all deduplicated — retries and replays are safe.
- **Refunds are transactional.** Cancelling within policy refunds the payment and flips the booking to `REFUNDED` inside a single transaction.
- **Audit trail.** Every staff/admin mutation is logged with actor, target and details.

## Project structure

```
.
├── backend
│   ├── src
│   │   ├── auth/            # register, login, refresh, password flows
│   │   ├── bookings/        # hold lifecycle, cancel/reschedule, policy
│   │   ├── availability/    # slot engine, conflicts, schedule
│   │   ├── pricing/         # rule evaluation, price breakdown
│   │   ├── payments/        # providers, webhook pipeline, refunds
│   │   ├── notifications/   # email templates, event-driven dispatch
│   │   ├── admin/           # overview, schedules, customers, settings, audit
│   │   ├── reports/         # revenue, bookings, utilization, popular slots
│   │   ├── common/          # guards, filters, services, utils
│   │   ├── database/        # models, migrations, seeders
│   │   └── main.ts
│   └── test/                # jest e2e config, in-memory test app, specs
└── frontend
    └── src
        ├── lib/             # API client, auth store, types, formatters
        ├── components/      # layout, guards, shared UI
        └── pages/           # public site, booking flow, dashboard, admin
```

## Configuration

All backend configuration lives in `.env` (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `PAYMENT_WEBHOOK_SECRET`, `DATABASE_URL`, …). For production, set `DB_DIALECT=postgres` and a `DATABASE_URL` — the schema and code are dialect-agnostic. Email delivery uses SMTP via `EMAIL_HOST`/`EMAIL_PORT` etc. (falls back to console logging).

Venue-level settings (hours, slot interval, hold duration, cancellation policy, currency) are editable at runtime by staff in the admin panel and persisted to the `settings` table.

## License

MIT © Muhib Ali Kazmi