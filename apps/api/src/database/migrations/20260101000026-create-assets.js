"use strict";

/**
 * Tracks files uploaded through the existing (already-hardened) /api/uploads
 * endpoint so the Website Studio media library can list, preview and delete
 * them — no new upload path, no new validation logic, this just records
 * what that endpoint already wrote to disk.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("assets", {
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
      url: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      file_name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      alt_text: {
        type: Sequelize.STRING(300),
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

    await queryInterface.addIndex("assets", ["acenta_id"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("assets");
  },
};
