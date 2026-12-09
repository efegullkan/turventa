"use strict";

/**
 * Live, draft-only nav/menu rows. `is_system` marks the built-in links
 * (Turlar, Hakkımızda, İletişim) that seed automatically for every agency —
 * an agency can hide a system item but never delete it, so the underlying
 * page always stays reachable through at least a direct URL and can be
 * re-shown later. Custom external links (is_system = false) can be freely
 * added, edited, reordered and deleted.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("website_nav_items", {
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
      label: {
        type: Sequelize.STRING(60),
        allowNull: false,
      },
      kind: {
        type: Sequelize.STRING(20),
        allowNull: false,
      },
      target: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      position: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      is_visible: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      is_system: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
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

    await queryInterface.addIndex("website_nav_items", ["acenta_id", "position"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("website_nav_items");
  },
};
