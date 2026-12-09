"use strict";

/**
 * Adds the "rejected" booking status (backward compatible — existing rows
 * keep their current status untouched) and a lightweight, manually-entered
 * payment-tracking pair of fields. These are NOT a payment gateway
 * integration: `collected_amount` is whatever the agency tells the system
 * they've received (cash, bank transfer, etc.), kept in sync with the
 * `booking_payments` ledger added in a later migration.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Postgres requires ADD VALUE outside of other DDL in the same
    // statement, but it's fine as its own statement here (not inside an
    // explicit transaction block).
    await queryInterface.sequelize.query(
      `ALTER TYPE "enum_bookings_status" ADD VALUE IF NOT EXISTS 'rejected';`
    );

    await queryInterface.addColumn("bookings", "payment_status", {
      type: Sequelize.STRING(20),
      allowNull: false,
      defaultValue: "unpaid",
    });
    await queryInterface.addColumn("bookings", "collected_amount", {
      type: Sequelize.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("bookings", "payment_status");
    await queryInterface.removeColumn("bookings", "collected_amount");
    // Removing an enum value is unsafe if any row already uses it — leaving
    // "rejected" in the type on rollback is intentional.
  },
};
