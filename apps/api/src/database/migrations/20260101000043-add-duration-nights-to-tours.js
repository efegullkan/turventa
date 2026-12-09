"use strict";

/**
 * Tours previously stored only a single "duration in days" integer. Agencies
 * price and advertise trips as "X gün Y gece" (days/nights), so nights needs
 * its own column rather than being derived from days at render time (a trip
 * doesn't always follow the naive nights = days - 1 rule).
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("tours", "duration_nights", {
      type: Sequelize.INTEGER,
      allowNull: true,
    });

    // Backfill existing rows with the conventional nights = days - 1 (never
    // negative), so pre-existing tours don't show "0 Gece" for a multi-day trip.
    await queryInterface.sequelize.query(
      `UPDATE tours SET duration_nights = GREATEST(duration_days - 1, 0) WHERE duration_nights IS NULL`
    );

    await queryInterface.changeColumn("tours", "duration_nights", {
      type: Sequelize.INTEGER,
      allowNull: false,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("tours", "duration_nights");
  },
};
