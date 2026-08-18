'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    await queryInterface.bulkInsert(
      'price_rules',
      [
        {
          id: '00000000-0000-0000-0000-000000000201',
          name: 'Base rate (per hour)',
          rule_type: 'BASE_RATE',
          multiplier: 1500,
          start_time: null,
          end_time: null,
          days_of_week: null,
          min_duration_minutes: null,
          max_duration_minutes: null,
          court_id: null,
          active: true,
          priority: 0,
          created_at: now,
          updated_at: now,
        },
        {
          id: '00000000-0000-0000-0000-000000000202',
          name: 'Peak evening (Mon–Fri 17:00–22:00)',
          rule_type: 'TIME_OF_DAY',
          multiplier: 1.25,
          start_time: '17:00',
          end_time: '22:00',
          days_of_week: JSON.stringify([1, 2, 3, 4, 5]),
          min_duration_minutes: null,
          max_duration_minutes: null,
          court_id: null,
          active: true,
          priority: 10,
          created_at: now,
          updated_at: now,
        },
        {
          id: '00000000-0000-0000-0000-000000000203',
          name: 'Weekend (Sat–Sun)',
          rule_type: 'DAY_OF_WEEK',
          multiplier: 1.15,
          start_time: null,
          end_time: null,
          days_of_week: JSON.stringify([0, 6]),
          min_duration_minutes: null,
          max_duration_minutes: null,
          court_id: null,
          active: true,
          priority: 20,
          created_at: now,
          updated_at: now,
        },
        {
          id: '00000000-0000-0000-0000-000000000204',
          name: 'Long session (120 min)',
          rule_type: 'DURATION',
          multiplier: 0.95,
          start_time: null,
          end_time: null,
          days_of_week: null,
          min_duration_minutes: 120,
          max_duration_minutes: null,
          court_id: null,
          active: true,
          priority: 30,
          created_at: now,
          updated_at: now,
        },
      ],
      {},
    );

    const settings = [
      {
        key: 'operatingHours',
        value: JSON.stringify({ openTime: '08:00', closeTime: '23:00' }),
        created_at: now,
        updated_at: now,
      },
      {
        key: 'slotIntervalMinutes',
        value: JSON.stringify(30),
        created_at: now,
        updated_at: now,
      },
      {
        key: 'minBookingMinutes',
        value: JSON.stringify(60),
        created_at: now,
        updated_at: now,
      },
      {
        key: 'maxBookingMinutes',
        value: JSON.stringify(180),
        created_at: now,
        updated_at: now,
      },
      {
        key: 'holdDurationMinutes',
        value: JSON.stringify(10),
        created_at: now,
        updated_at: now,
      },
      {
        key: 'currency',
        value: JSON.stringify('PKR'),
        created_at: now,
        updated_at: now,
      },
      {
        key: 'cancellationPolicy',
        value: JSON.stringify({
          hoursBeforeStart: 4,
          refundPercent: 100,
          noShowRefundPercent: 0,
        }),
        created_at: now,
        updated_at: now,
      },
      {
        key: 'venue',
        value: JSON.stringify({
          name: 'Apex Padel',
          tagline: 'Four courts. One venue.',
          phone: '+92 000 0000000',
          email: 'hello@apexpadel.example',
          address: '123 Sports Avenue, Your City',
          timezone: 'Asia/Karachi',
        }),
        created_at: now,
        updated_at: now,
      },
    ];

    await queryInterface.bulkInsert('settings', settings, {});
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('settings', null, {});
    await queryInterface.bulkDelete('price_rules', null, {});
  },
};