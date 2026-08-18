'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('bookings', {
      id: { type: Sequelize.UUID, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
      booking_reference: { type: Sequelize.STRING(24), allowNull: false, unique: true },
      user_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onDelete: 'SET NULL',
      },
      court_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'courts', key: 'id' },
        onDelete: 'RESTRICT',
      },
      start_time: { type: Sequelize.DATE, allowNull: false },
      end_time: { type: Sequelize.DATE, allowNull: false },
      duration_minutes: { type: Sequelize.INTEGER, allowNull: false },
      status: {
        type: Sequelize.ENUM(
          'HELD',
          'PENDING',
          'CONFIRMED',
          'COMPLETED',
          'CANCELLED',
          'EXPIRED',
          'REFUNDED',
        ),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      hold_expires_at: { type: Sequelize.DATE, allowNull: true },
      total_amount: { type: Sequelize.INTEGER, allowNull: false },
      currency: { type: Sequelize.STRING(8), allowNull: false, defaultValue: 'PKR' },
      source: { type: Sequelize.ENUM('CUSTOMER', 'STAFF'), allowNull: false, defaultValue: 'CUSTOMER' },
      cancellation_reason: { type: Sequelize.TEXT, allowNull: true },
      cancelled_at: { type: Sequelize.DATE, allowNull: true },
      rescheduled_from_id: { type: Sequelize.UUID, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    await queryInterface.addIndex('bookings', ['court_id', 'start_time']);
    await queryInterface.addIndex('bookings', ['start_time', 'status']);
    await queryInterface.addIndex('bookings', ['user_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('bookings');
  },
};