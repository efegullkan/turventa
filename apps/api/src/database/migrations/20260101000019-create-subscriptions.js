"use strict";

/**
 * One current subscription row per agency (unique on acenta_id). Plan
 * changes, extensions and status transitions update this row in place;
 * the "who/when/why" history for each of those lives in audit_logs instead
 * of a separate subscription-history table, so there's exactly one place
 * that records it.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("subscriptions", {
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
      package_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "packages", key: "id" },
        onDelete: "RESTRICT",
        onUpdate: "CASCADE",
      },
      status: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: "trial",
      },
      trial_starts_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      trial_ends_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      current_period_start: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      current_period_end: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      cancelled_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      cancel_reason: {
        type: Sequelize.TEXT,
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

    await queryInterface.addIndex("subscriptions", ["status"]);
    await queryInterface.addIndex("subscriptions", ["package_id"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("subscriptions");
  },
};
