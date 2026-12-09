"use strict";

/**
 * Per-agency tour categories. Standard categories are seeded lazily (see
 * services/tour-categories.service.ts `ensureDefaultCategoriesSeeded`) the
 * first time an agency touches its category list, rather than at
 * registration — the same lazy-seed pattern already used for Website Studio
 * defaults (website-bootstrap.service.ts). Each agency can freely rename,
 * add to, or remove from its own list; names only need to be unique within
 * one agency, not globally.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("tour_categories", {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      acenta_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "agencies", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      name: { type: Sequelize.STRING(100), allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
    });

    await queryInterface.addIndex("tour_categories", ["acenta_id", "name"], {
      name: "tour_categories_acenta_name_unique",
      unique: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("tour_categories");
  },
};
