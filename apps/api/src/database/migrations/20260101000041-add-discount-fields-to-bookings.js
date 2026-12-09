"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("bookings", "campaign_id", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "campaigns", key: "id" },
      onDelete: "SET NULL",
    });
    await queryInterface.addColumn("bookings", "discount_code_id", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "discount_codes", key: "id" },
      onDelete: "SET NULL",
    });
    // The pre-discount subtotal is intentionally NOT stored separately — it
    // is always exactly totalPrice + discountAmount, and storing it too
    // would risk the two drifting apart. totalPrice remains the single
    // final, post-discount amount, as it always has been.
    await queryInterface.addColumn("bookings", "discount_amount", {
      type: Sequelize.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    });
    await queryInterface.addColumn("bookings", "utm_source", { type: Sequelize.STRING(100), allowNull: true });
    await queryInterface.addColumn("bookings", "utm_medium", { type: Sequelize.STRING(100), allowNull: true });
    await queryInterface.addColumn("bookings", "utm_campaign", { type: Sequelize.STRING(100), allowNull: true });
    // Correlates a booking back to its analytics session — purely an
    // attribution/debugging key, never used for authentication or to look
    // up another customer's data.
    await queryInterface.addColumn("bookings", "analytics_session_id", { type: Sequelize.STRING(100), allowNull: true });

    await queryInterface.addIndex("bookings", ["campaign_id"], { name: "bookings_campaign_idx" });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex("bookings", "bookings_campaign_idx");
    await queryInterface.removeColumn("bookings", "analytics_session_id");
    await queryInterface.removeColumn("bookings", "utm_campaign");
    await queryInterface.removeColumn("bookings", "utm_medium");
    await queryInterface.removeColumn("bookings", "utm_source");
    await queryInterface.removeColumn("bookings", "discount_amount");
    await queryInterface.removeColumn("bookings", "discount_code_id");
    await queryInterface.removeColumn("bookings", "campaign_id");
  },
};
