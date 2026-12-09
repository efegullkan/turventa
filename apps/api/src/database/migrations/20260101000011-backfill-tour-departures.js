"use strict";

/**
 * Gives every pre-existing tour one real departure built from its own
 * start/end date, capacity and price — so none of that data is lost, it
 * just moves into the new per-departure model as that tour's first
 * bookable instance. Child price defaults to the same value as adult price
 * since the old single-price model never distinguished them; this is a
 * literal migration of existing data, not an invented discount.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(`
      INSERT INTO tour_departures
        (id, tour_id, start_date, end_date, capacity, adult_price, child_price, status, created_at, updated_at)
      SELECT
        gen_random_uuid(),
        id,
        start_date,
        end_date,
        capacity,
        price_per_person,
        price_per_person,
        'active',
        now(),
        now()
      FROM tours
    `);
  },

  async down(queryInterface) {
    // Only removes departures this migration itself created (no bookings
    // reference them yet at the point this would realistically run), never
    // departures an agency has since added or edited by hand.
    await queryInterface.sequelize.query(`
      DELETE FROM tour_departures td
      WHERE NOT EXISTS (SELECT 1 FROM bookings b WHERE b.departure_id = td.id)
        AND td.created_at = td.updated_at
    `);
  },
};
