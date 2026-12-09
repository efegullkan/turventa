"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("bookings", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      acenta_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "agencies", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      tour_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "tours", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      customer_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "customers", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      status: {
        type: Sequelize.ENUM("pending", "confirmed", "cancelled", "completed"),
        allowNull: false,
        defaultValue: "pending",
      },
      participant_count: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      total_price: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
      },
      currency: {
        type: Sequelize.STRING(3),
        allowNull: false,
        defaultValue: "TRY",
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("now"),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("now"),
      },
    });

    await queryInterface.addIndex("bookings", ["acenta_id"]);
    await queryInterface.addIndex("bookings", ["tour_id"]);
    await queryInterface.addIndex("bookings", ["customer_id"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("bookings");
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_bookings_status";');
  },
};
