"use strict";

/**
 * Immutable trail of every critical platform-admin action (agency suspend/
 * activate, package create/update, subscription plan change, extension,
 * trial change). `admin_id` has no FK — deliberately: an audit record must
 * survive even if the admin account is ever removed, and it must never be
 * mutated or deleted by normal agency users (no agency-scoped route ever
 * touches this table). `changes` is a JSON before/after summary and must
 * never contain passwords, JWTs or secrets — enforced by convention in
 * audit-log.service.ts, which is the only place that writes to this table.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("audit_logs", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      admin_id: {
        type: Sequelize.UUID,
        allowNull: true,
      },
      admin_name: {
        type: Sequelize.STRING(150),
        allowNull: true,
      },
      action: {
        type: Sequelize.STRING(60),
        allowNull: false,
      },
      target_type: {
        type: Sequelize.STRING(40),
        allowNull: false,
      },
      target_id: {
        type: Sequelize.UUID,
        allowNull: true,
      },
      reason: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      changes: {
        type: Sequelize.JSONB,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("now"),
      },
    });

    await queryInterface.addIndex("audit_logs", ["target_type", "target_id"]);
    await queryInterface.addIndex("audit_logs", ["created_at"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("audit_logs");
  },
};
