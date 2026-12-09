"use strict";

/**
 * Backward-compatible: all new columns are nullable. Existing bookings
 * predate the departures feature and keep `departure_id = NULL` /
 * `*_price_snapshot = NULL` forever — their `total_price` (already a stored
 * snapshot, not recomputed) is untouched, satisfying "eski rezervasyonların
 * tutarı değişmesin" trivially since this migration never writes to
 * existing rows.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("bookings", "departure_id", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "tour_departures", key: "id" },
      onDelete: "SET NULL",
      onUpdate: "CASCADE",
    });
    await queryInterface.addColumn("bookings", "adult_price_snapshot", {
      type: Sequelize.DECIMAL(10, 2),
      allowNull: true,
    });
    await queryInterface.addColumn("bookings", "child_price_snapshot", {
      type: Sequelize.DECIMAL(10, 2),
      allowNull: true,
    });

    await queryInterface.addIndex("bookings", ["departure_id"]);
  },

  async down(queryInterface) {
    await queryInterface.removeIndex("bookings", ["departure_id"]);
    await queryInterface.removeColumn("bookings", "departure_id");
    await queryInterface.removeColumn("bookings", "adult_price_snapshot");
    await queryInterface.removeColumn("bookings", "child_price_snapshot");
  },
};
