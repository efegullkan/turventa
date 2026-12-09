"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("discount_usages", {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      acenta_id: { type: Sequelize.UUID, allowNull: false, references: { model: "agencies", key: "id" }, onDelete: "CASCADE" },
      campaign_id: { type: Sequelize.UUID, allowNull: false, references: { model: "campaigns", key: "id" }, onDelete: "CASCADE" },
      discount_code_id: { type: Sequelize.UUID, allowNull: true, references: { model: "discount_codes", key: "id" }, onDelete: "SET NULL" },
      booking_id: { type: Sequelize.UUID, allowNull: false, references: { model: "bookings", key: "id" }, onDelete: "CASCADE" },
      customer_id: { type: Sequelize.UUID, allowNull: true, references: { model: "customers", key: "id" }, onDelete: "SET NULL" },
      amount_before_discount: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      discount_amount: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      amount_after_discount: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      // 'applied' | 'reversed' — flips to reversed when the originating
      // booking is cancelled, which also frees the usage slot back up (see
      // services/discounts.service.ts reverseUsageForBooking).
      status: { type: Sequelize.STRING(10), allowNull: false, defaultValue: "applied" },
      used_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      reversed_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
    });

    // One usage row per booking — the idempotency guard against double-
    // counting the same booking's discount.
    await queryInterface.addIndex("discount_usages", ["booking_id"], { unique: true, name: "discount_usages_booking_unique" });
    await queryInterface.addIndex("discount_usages", ["campaign_id", "status"], { name: "discount_usages_campaign_status_idx" });
    await queryInterface.addIndex("discount_usages", ["discount_code_id", "status"], { name: "discount_usages_code_status_idx" });
    await queryInterface.addIndex("discount_usages", ["campaign_id", "customer_id", "status"], {
      name: "discount_usages_campaign_customer_status_idx",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("discount_usages");
  },
};
