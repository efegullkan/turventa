"use strict";

/**
 * An immutable, append-only ledger of manually-logged payment/refund
 * entries an agency records against a booking. Not a payment gateway —
 * no card data, no processor calls. `bookings.collected_amount` /
 * `payment_status` are kept in sync with this ledger whenever an entry is
 * added (see services/booking-payments.service.ts).
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("booking_payments", {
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
      booking_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "bookings", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      type: {
        type: Sequelize.STRING(20),
        allowNull: false,
      },
      amount: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
      },
      note: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      created_by_user_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "users", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE",
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("now"),
      },
    });

    await queryInterface.addIndex("booking_payments", ["booking_id"]);
    await queryInterface.addIndex("booking_payments", ["acenta_id"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("booking_payments");
  },
};
