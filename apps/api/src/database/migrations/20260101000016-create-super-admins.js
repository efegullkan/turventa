"use strict";

/**
 * Platform super-admin accounts — intentionally a completely separate table
 * from `users`, not a role flag on it. Agency users are always scoped to an
 * `acenta_id`; a platform admin isn't scoped to any agency at all, and never
 * will be. Keeping them in their own table means the existing tenant-scoped
 * `users` table and its login/role logic are never touched by this feature,
 * and a super-admin account can never be created through the public agency
 * registration endpoint (which only ever inserts into `users`).
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("super_admins", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      name: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      email: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true,
      },
      password_hash: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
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
    await queryInterface.dropTable("super_admins");
  },
};
