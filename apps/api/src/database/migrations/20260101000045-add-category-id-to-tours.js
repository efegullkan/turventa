"use strict";

/**
 * Replaces the old free-text `category` string on tours with a real FK to
 * `tour_categories`. Every distinct (acenta_id, category) pair already in
 * use gets turned into a real category row first, so no existing tour's
 * category is lost or silently reset during the cutover.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("tours", "category_id", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "tour_categories", key: "id" },
      onDelete: "RESTRICT",
      onUpdate: "CASCADE",
    });

    // Turn every distinct (agency, category-text) pair already in use into a
    // real tour_categories row, then point each tour at its matching row.
    await queryInterface.sequelize.query(`
      INSERT INTO tour_categories (id, acenta_id, name, created_at, updated_at)
      SELECT gen_random_uuid(), t.acenta_id, t.category, now(), now()
      FROM (SELECT DISTINCT acenta_id, category FROM tours) t
      WHERE NOT EXISTS (
        SELECT 1 FROM tour_categories tc WHERE tc.acenta_id = t.acenta_id AND tc.name = t.category
      )
    `);

    await queryInterface.sequelize.query(`
      UPDATE tours t
      SET category_id = tc.id
      FROM tour_categories tc
      WHERE tc.acenta_id = t.acenta_id AND tc.name = t.category AND t.category_id IS NULL
    `);

    await queryInterface.changeColumn("tours", "category_id", {
      type: Sequelize.UUID,
      allowNull: false,
      references: { model: "tour_categories", key: "id" },
      onDelete: "RESTRICT",
      onUpdate: "CASCADE",
    });

    await queryInterface.addIndex("tours", ["category_id"], { name: "tours_category_id_idx" });

    await queryInterface.removeColumn("tours", "category");
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.addColumn("tours", "category", {
      type: Sequelize.STRING(100),
      allowNull: true,
    });

    await queryInterface.sequelize.query(`
      UPDATE tours t
      SET category = tc.name
      FROM tour_categories tc
      WHERE tc.id = t.category_id
    `);

    await queryInterface.changeColumn("tours", "category", {
      type: Sequelize.STRING(100),
      allowNull: false,
    });

    await queryInterface.removeColumn("tours", "category_id");
  },
};
