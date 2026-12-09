"use strict";

/**
 * One row per agency (1:1, like subscriptions). `draft_theme` is the live,
 * always-mutable working copy an agency edits in the Website Studio.
 * `published_snapshot` is a frozen JSON copy (theme + sections + nav +
 * page SEO, all serialized together) written only by the publish action —
 * the public site reads exclusively from this column, never from the draft
 * tables, so in-progress edits can never leak onto the live site. NULL
 * `published_snapshot` (every pre-existing agency, and any agency that
 * hasn't published yet) falls back to a safe built-in default theme at the
 * application layer — see services/website-theme.service.ts.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("website_settings", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      acenta_id: {
        type: Sequelize.UUID,
        allowNull: false,
        unique: true,
        references: { model: "agencies", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      status: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: "draft",
      },
      draft_theme: {
        type: Sequelize.JSONB,
        allowNull: false,
        defaultValue: {},
      },
      published_snapshot: {
        type: Sequelize.JSONB,
        allowNull: true,
      },
      last_saved_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      published_at: {
        type: Sequelize.DATE,
        allowNull: true,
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
  },

  async down(queryInterface) {
    await queryInterface.dropTable("website_settings");
  },
};
