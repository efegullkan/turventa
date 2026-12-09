"use strict";

/**
 * Team access control. `permissions` lists the dashboard modules a staff
 * ("member") user may use — the agency's main manager ("admin") ignores it
 * and always has everything. `is_active` lets the main manager switch a
 * staff user off (immediately locking them out) without deleting their
 * record; only active users count against the plan's user limit.
 *
 * Staff users that already exist were able to use the whole dashboard before
 * this migration, so they're granted every permission to keep their access
 * unchanged; the main manager can narrow it afterwards.
 */

const ALL_MEMBER_PERMISSIONS = [
  "bookings.view",
  "bookings.manage",
  "tours.view",
  "tours.manage",
  "customers.view",
  "customers.manage",
  "campaigns.view",
  "campaigns.manage",
  "reports.view",
  "website.manage",
  "blog.manage",
  "settings.manage",
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("users", "permissions", {
      type: Sequelize.JSONB,
      allowNull: false,
      defaultValue: [],
    });
    await queryInterface.addColumn("users", "is_active", {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });
    await queryInterface.addColumn("users", "last_login_at", {
      type: Sequelize.DATE,
      allowNull: true,
    });

    await queryInterface.sequelize.query(
      `UPDATE users SET permissions = '${JSON.stringify(ALL_MEMBER_PERMISSIONS)}'::jsonb WHERE role = 'member'`
    );
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("users", "last_login_at");
    await queryInterface.removeColumn("users", "is_active");
    await queryInterface.removeColumn("users", "permissions");
  },
};
