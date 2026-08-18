'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    const courts = [
      {
        id: '00000000-0000-0000-0000-000000000101',
        name: 'Court 1',
        description:
          'Our flagship indoor court. Consistent lighting, tournament-grade glass and a comfortable viewing area trackside.',
        type: 'indoor',
        status: 'AVAILABLE',
        features: JSON.stringify(['Indoor', 'Tournament glass', 'LED lighting', 'Viewing area']),
        image_url: null,
        sort_order: 1,
        price_multiplier: 1.0,
        created_at: now,
        updated_at: now,
      },
      {
        id: '00000000-0000-0000-0000-000000000102',
        name: 'Court 2',
        description:
          'Same surface, slightly tighter bounce — the favourite for our evening peak. Floodlit for night play.',
        type: 'indoor',
        status: 'AVAILABLE',
        features: JSON.stringify(['Indoor', 'Floodlit', 'LED lighting']),
        image_url: null,
        sort_order: 2,
        price_multiplier: 1.0,
        created_at: now,
        updated_at: now,
      },
      {
        id: '00000000-0000-0000-0000-000000000103',
        name: 'Court 3',
        description:
          'Open-air court with a wind-protected wall. Built to keep the ball honest on breezy evenings.',
        type: 'outdoor',
        status: 'AVAILABLE',
        features: JSON.stringify(['Outdoor', 'Wind protection', 'Floodlit']),
        image_url: null,
        sort_order: 3,
        price_multiplier: 1.0,
        created_at: now,
        updated_at: now,
      },
      {
        id: '00000000-0000-0000-0000-000000000104',
        name: 'Court 4',
        description:
          'The coaching court. Compact approach, same competition dimensions — used for lessons and player development.',
        type: 'indoor',
        status: 'AVAILABLE',
        features: JSON.stringify(['Indoor', 'Coaching', 'LED lighting']),
        image_url: null,
        sort_order: 4,
        price_multiplier: 1.0,
        created_at: now,
        updated_at: now,
      },
    ];

    const rows = await queryInterface.sequelize.query('SELECT id FROM courts', {
      type: queryInterface.sequelize.QueryTypes.SELECT,
    });
    const existing = new Set(rows.map((r) => r.id));
    const missing = courts.filter((c) => !existing.has(c.id));
    if (missing.length) {
      await queryInterface.bulkInsert('courts', missing, {});
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('courts', null, {});
  },
};