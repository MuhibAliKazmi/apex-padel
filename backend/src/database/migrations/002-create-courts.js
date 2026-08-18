'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('courts', {
      id: { type: Sequelize.UUID, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
      name: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      description: { type: Sequelize.TEXT, allowNull: true },
      type: { type: Sequelize.STRING(40), allowNull: true },
      status: {
        type: Sequelize.ENUM('AVAILABLE', 'MAINTENANCE', 'CLOSED'),
        allowNull: false,
        defaultValue: 'AVAILABLE',
      },
      features: { type: Sequelize.JSON, allowNull: false, defaultValue: '[]' },
      image_url: { type: Sequelize.STRING(500), allowNull: true },
      sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      price_multiplier: { type: Sequelize.DECIMAL(4, 2), allowNull: false, defaultValue: 1 },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    await queryInterface.createTable('court_blocks', {
      id: { type: Sequelize.UUID, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
      court_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'courts', key: 'id' },
        onDelete: 'CASCADE',
      },
      starts_at: { type: Sequelize.DATE, allowNull: false },
      ends_at: { type: Sequelize.DATE, allowNull: false },
      reason: { type: Sequelize.TEXT, allowNull: false },
      created_by: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
      },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    await queryInterface.addIndex('court_blocks', ['court_id', 'starts_at', 'ends_at']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('court_blocks');
    await queryInterface.dropTable('courts');
  },
};