"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(
      `ALTER TYPE "enum_tour_departures_status" ADD VALUE IF NOT EXISTS 'cancelled';`
    );

    await queryInterface.addColumn("tour_departures", "meeting_point", {
      type: Sequelize.STRING(255),
      allowNull: true,
    });

    await queryInterface.addColumn("bookings", "idempotency_key", {
      type: Sequelize.STRING(100),
      allowNull: true,
    });

    // Postgres treats NULLs as distinct in a unique index, so rows without an
    // idempotency key (every booking created before this migration, plus any
    // dashboard booking that doesn't send one) are unaffected.
    await queryInterface.addIndex("bookings", ["customer_id", "idempotency_key"], {
      unique: true,
      name: "bookings_customer_idempotency_unique",
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex("bookings", "bookings_customer_idempotency_unique");
    await queryInterface.removeColumn("bookings", "idempotency_key");
    await queryInterface.removeColumn("tour_departures", "meeting_point");
    // Postgres can't drop an enum value — the 'cancelled' value stays in the
    // type, which is harmless (down migrations here are a dev-time escape
    // hatch, not something run against a populated production enum).
  },
};
