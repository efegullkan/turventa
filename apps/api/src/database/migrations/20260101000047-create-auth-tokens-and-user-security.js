"use strict";

/**
 * One table for the single-use emailed links (password reset, e-mail
 * verification): only a SHA-256 hash of the token is stored, so a database
 * leak does not hand out working links.
 *
 * Also gives users `email_verified_at` (existing accounts are treated as
 * verified — they were created before verification existed) and a
 * `token_version` that is bumped whenever a password changes, which signs out
 * every other session that password protected.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("auth_tokens", {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "users", key: "id" },
        onDelete: "CASCADE",
      },
      type: { type: Sequelize.STRING(20), allowNull: false },
      token_hash: { type: Sequelize.STRING(64), allowNull: false, unique: true },
      expires_at: { type: Sequelize.DATE, allowNull: false },
      used_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("now") },
    });
    await queryInterface.addIndex("auth_tokens", ["user_id", "type"]);

    await queryInterface.addColumn("users", "email_verified_at", { type: Sequelize.DATE, allowNull: true });
    await queryInterface.addColumn("users", "token_version", {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });
    await queryInterface.sequelize.query("UPDATE users SET email_verified_at = created_at WHERE email_verified_at IS NULL");
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("users", "token_version");
    await queryInterface.removeColumn("users", "email_verified_at");
    await queryInterface.dropTable("auth_tokens");
  },
};
