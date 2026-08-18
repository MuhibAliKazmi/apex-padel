import { Sequelize } from 'sequelize';
import * as path from 'path';
import * as fs from 'fs';

const MIGRATIONS_DIR = path.join(__dirname, '../../src/database/migrations');

/** Runs the real migration files against a fresh test database. */
export async function runMigrations(sequelize: Sequelize): Promise<void> {
  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.js'))
    .sort();

  for (const file of files) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const migration = require(path.join(MIGRATIONS_DIR, file));
    await migration.up(sequelize.getQueryInterface(), Sequelize);
  }
}

export async function seedBaseline(sequelize: Sequelize): Promise<void> {
  const now = new Date();
  const bcrypt = require('bcryptjs');
  const salt = bcrypt.genSaltSync(10);

  await sequelize.query(
    `INSERT INTO users (id, email, password_hash, first_name, last_name, phone, role, email_verified_at, is_active, created_at, updated_at)
     VALUES
      ('00000000-0000-0000-0000-000000000001', 'admin@test.apex', '${bcrypt.hashSync('Admin1234!', salt)}', 'Apex', 'Admin', NULL, 'SUPER_ADMIN', '${now.toISOString()}', 1, '${now.toISOString()}', '${now.toISOString()}'),
      ('00000000-0000-0000-0000-000000000002', 'staff@test.apex', '${bcrypt.hashSync('Staff1234!', salt)}', 'Apex', 'Staff', NULL, 'STAFF', '${now.toISOString()}', 1, '${now.toISOString()}', '${now.toISOString()}'),
      ('00000000-0000-0000-0000-000000000003', 'player@test.apex', '${bcrypt.hashSync('Player1234!', salt)}', 'Test', 'Player', NULL, 'CUSTOMER', '${now.toISOString()}', 1, '${now.toISOString()}', '${now.toISOString()}')`,
  );

  await sequelize.query(
    `INSERT INTO courts (id, name, description, type, status, features, image_url, sort_order, price_multiplier, created_at, updated_at)
     VALUES ${[1, 2, 3, 4]
       .map(
         (i) =>
           `('00000000-0000-0000-0000-00000000010${i}', 'Court ${i}', NULL, 'indoor', 'AVAILABLE', '[]', NULL, ${i}, 1, '${now.toISOString()}', '${now.toISOString()}')`,
       )
       .join(',\n')}`,
  );

  await sequelize.query(
    `INSERT INTO price_rules (id, name, rule_type, multiplier, start_time, end_time, days_of_week, min_duration_minutes, max_duration_minutes, court_id, active, priority, created_at, updated_at)
     VALUES
      ('00000000-0000-0000-0000-000000000201', 'Base', 'BASE_RATE', 1500, NULL, NULL, NULL, NULL, NULL, NULL, 1, 0, '${now.toISOString()}', '${now.toISOString()}'),
      ('00000000-0000-0000-0000-000000000202', 'Peak', 'TIME_OF_DAY', 1.25, '17:00', '22:00', '${JSON.stringify([1, 2, 3, 4, 5])}', NULL, NULL, NULL, 1, 10, '${now.toISOString()}', '${now.toISOString()}'),
      ('00000000-0000-0000-0000-000000000203', 'Weekend', 'DAY_OF_WEEK', 1.15, NULL, NULL, '${JSON.stringify([0, 6])}', NULL, NULL, NULL, 1, 20, '${now.toISOString()}', '${now.toISOString()}'),
      ('00000000-0000-0000-0000-000000000204', 'Long', 'DURATION', 0.95, NULL, NULL, NULL, 120, NULL, NULL, 1, 30, '${now.toISOString()}', '${now.toISOString()}')`,
  );

  const settings = [
    ['operatingHours', JSON.stringify({ openTime: '08:00', closeTime: '23:00' })],
    ['slotIntervalMinutes', JSON.stringify(30)],
    ['minBookingMinutes', JSON.stringify(60)],
    ['maxBookingMinutes', JSON.stringify(180)],
    ['holdDurationMinutes', JSON.stringify(10)],
    ['currency', JSON.stringify('PKR')],
    ['cancellationPolicy', JSON.stringify({ hoursBeforeStart: 4, refundPercent: 100, noShowRefundPercent: 0 })],
    ['venue', JSON.stringify({ name: 'Apex Test', tagline: '', phone: '', email: '', address: '', timezone: 'Asia/Karachi' })],
  ];
  for (const [key, value] of settings) {
    await sequelize.query(
      `INSERT INTO settings (key, value, created_at, updated_at) VALUES ('${key}', '${value.replace(/'/g, "''")}', '${now.toISOString()}', '${now.toISOString()}')`,
    );
  }
}