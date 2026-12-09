"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("discount_codes", {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      acenta_id: { type: Sequelize.UUID, allowNull: false, references: { model: "agencies", key: "id" }, onDelete: "CASCADE" },
      campaign_id: { type: Sequelize.UUID, allowNull: false, references: { model: "campaigns", key: "id" }, onDelete: "CASCADE" },
      // Always stored normalized: trimmed and uppercased — see
      // services/discounts.service.ts normalizeCode().
      code: { type: Sequelize.STRING(40), allowNull: false },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      // Null = inherits the parent campaign's start_at/end_at entirely. When
      // set, both the code's own window AND the campaign's window must pass.
      start_at: { type: Sequelize.DATE, allowNull: true },
      end_at: { type: Sequelize.DATE, allowNull: true },
      usage_limit: { type: Sequelize.INTEGER, allowNull: true },
      per_customer_limit: { type: Sequelize.INTEGER, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
    });

    // Case-insensitivity is already guaranteed by always storing the
    // normalized (uppercased) form — a plain unique index is enough.
    await queryInterface.addIndex("discount_codes", ["acenta_id", "code"], {
      unique: true,
      name: "discount_codes_acenta_code_unique",
    });
    await queryInterface.addIndex("discount_codes", ["campaign_id"], { name: "discount_codes_campaign_idx" });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("discount_codes");
  },
};
