"use strict";

/**
 * Records when, and which version of, the legal texts a user accepted at
 * sign-up. Accounts created before this existed stay NULL (no acceptance on
 * record) — they are asked nothing retroactively, but the gap is visible.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("users", "terms_accepted_at", { type: Sequelize.DATE, allowNull: true });
    await queryInterface.addColumn("users", "terms_version", { type: Sequelize.STRING(20), allowNull: true });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("users", "terms_version");
    await queryInterface.removeColumn("users", "terms_accepted_at");
  },
};
