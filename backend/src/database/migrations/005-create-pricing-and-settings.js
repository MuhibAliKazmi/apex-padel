'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('price_rules', {
      id: { type: Sequelize.UUID, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
      name: { type: Sequelize.STRING(100), allowNull: false },
      rule_type: {
        type: Sequelize.ENUM('BASE_RATE', 'TIME_OF_DAY', 'DAY_OF_WEEK', 'DURATION', 'COURT_MULTIPLIER'),
        allowNull: false,
      },
      multiplier: { type: Sequelize.DECIMAL(6, 2), allowNull: false, defaultValue: 1 },
      start_time: { type: Sequelize.STRING(5), allowNull: true },
      end_time: { type: Sequelize.STRING(5), allowNull: true },
      days_of_week: { type: Sequelize.JSON, allowNull: true },
      min_duration_minutes: { type: Sequelize.INTEGER, allowNull: true },
      max_duration_minutes: { type: Sequelize.INTEGER, allowNull: true },
      court_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'courts', key: 'id' },
        onDelete: 'CASCADE',
      },
      active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      priority: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 100 },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    await queryInterface.createTable('settings', {
      key: { type: Sequelize.STRING(80), primaryKey: true, allowNull: false },
      value: { type: Sequelize.TEXT, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    await queryInterface.createTable('booking_idempotency_keys', {
      id: { type: Sequelize.UUID, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
      key: { type: Sequelize.STRING(120), allowNull: false, unique: true },
      booking_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'bookings', key: 'id' },
        onDelete: 'CASCADE',
      },
      user_id: { type: Sequelize.UUID, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('booking_idempotency_keys');
    await queryInterface.dropTable('settings');
    await queryInterface.dropTable('price_rules');
  },
};