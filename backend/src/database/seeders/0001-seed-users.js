'use strict';

const bcrypt = require('bcryptjs');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const salt = bcrypt.genSaltSync(12);
    const now = new Date();

    const users = [
      {
        id: '00000000-0000-0000-0000-000000000001',
        email: 'admin@apexpadel.example',
        password_hash: bcrypt.hashSync('ApexAdmin123!', salt),
        first_name: 'Apex',
        last_name: 'Admin',
        phone: null,
        role: 'SUPER_ADMIN',
        email_verified_at: now,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: '00000000-0000-0000-0000-000000000002',
        email: 'staff@apexpadel.example',
        password_hash: bcrypt.hashSync('ApexStaff123!', salt),
        first_name: 'Apex',
        last_name: 'Staff',
        phone: null,
        role: 'STAFF',
        email_verified_at: now,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: '00000000-0000-0000-0000-000000000003',
        email: 'player@apexpadel.example',
        password_hash: bcrypt.hashSync('ApexPlayer123!', salt),
        first_name: 'Demo',
        last_name: 'Player',
        phone: '+92 300 0000000',
        role: 'CUSTOMER',
        email_verified_at: now,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ];

    const rows = await queryInterface.sequelize.query('SELECT id FROM users', {
      type: queryInterface.sequelize.QueryTypes.SELECT,
    });
    const existing = new Set(rows.map((r) => r.id));
    const missing = users.filter((u) => !existing.has(u.id));
    if (missing.length) {
      await queryInterface.bulkInsert('users', missing, {});
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', null, {});
  },
};