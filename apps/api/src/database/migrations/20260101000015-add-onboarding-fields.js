"use strict";

/**
 * Adds self-service onboarding tracking to agencies. Backward compatible:
 * every pre-existing agency is backfilled as already-completed (step 5,
 * completed_at = its own created_at) so no existing account is ever routed
 * into the wizard. Only agencies created AFTER this migration start at
 * step 1 / incomplete, via the model's own defaults.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("agencies", "city", {
      type: Sequelize.STRING(100),
      allowNull: true,
    });
    await queryInterface.addColumn("agencies", "onboarding_step", {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 1,
    });
    await queryInterface.addColumn("agencies", "onboarding_completed_at", {
      type: Sequelize.DATE,
      allowNull: true,
    });

    await queryInterface.sequelize.query(`
      UPDATE agencies
      SET onboarding_step = 5, onboarding_completed_at = created_at
      WHERE onboarding_completed_at IS NULL
    `);
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("agencies", "city");
    await queryInterface.removeColumn("agencies", "onboarding_step");
    await queryInterface.removeColumn("agencies", "onboarding_completed_at");
  },
};
