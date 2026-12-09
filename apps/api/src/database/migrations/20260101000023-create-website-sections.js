"use strict";

/**
 * Live, draft-only rows an agency edits in the page builder (home page
 * only, for now — `page_type` is kept on the row so a future page could
 * reuse the same mechanism without a new table). Publishing copies the
 * current set of these rows into website_settings.published_snapshot;
 * these rows themselves are never read by the public site.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("website_sections", {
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
      page_type: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: "home",
      },
      type: {
        type: Sequelize.STRING(30),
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
      config: {
        type: Sequelize.JSONB,
        allowNull: false,
        defaultValue: {},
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

    await queryInterface.addIndex("website_sections", ["acenta_id", "page_type", "position"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("website_sections");
  },
};
