"use strict";

/**
 * Platform-controlled account status, separate from onboarding and separate
 * from subscription lifecycle. 'suspended' blocks login, dashboard access
 * (even with an already-issued token — enforced in middleware/auth.ts) and
 * the public storefront (enforced via agencies.service.findActiveAgencyBySlug).
 * Backward compatible: every existing agency defaults to 'active' via the
 * column default, so no current account is affected.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("agencies", "status", {
      type: Sequelize.STRING(20),
      allowNull: false,
      defaultValue: "active",
    });
    await queryInterface.addColumn("agencies", "suspended_at", {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await queryInterface.addColumn("agencies", "suspended_reason", {
      type: Sequelize.TEXT,
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("agencies", "status");
    await queryInterface.removeColumn("agencies", "suspended_at");
    await queryInterface.removeColumn("agencies", "suspended_reason");
  },
};
