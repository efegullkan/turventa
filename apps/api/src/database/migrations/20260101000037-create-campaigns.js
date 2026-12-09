"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("campaigns", {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      acenta_id: { type: Sequelize.UUID, allowNull: false, references: { model: "agencies", key: "id" }, onDelete: "CASCADE" },
      name: { type: Sequelize.STRING(150), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      short_promo_text: { type: Sequelize.STRING(200), allowNull: true },
      banner_image_url: { type: Sequelize.STRING(500), allowNull: true },
      discount_type: { type: Sequelize.STRING(10), allowNull: false }, // 'percentage' | 'fixed'
      discount_value: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      max_discount_amount: { type: Sequelize.DECIMAL(10, 2), allowNull: true },
      minimum_amount: { type: Sequelize.DECIMAL(10, 2), allowNull: true },
      start_at: { type: Sequelize.DATE, allowNull: false },
      end_at: { type: Sequelize.DATE, allowNull: false },
      usage_limit: { type: Sequelize.INTEGER, allowNull: true },
      per_customer_limit: { type: Sequelize.INTEGER, allowNull: true },
      applies_to_all_tours: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      requires_code: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      show_on_public_site: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      show_on_homepage_banner: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      show_discount_tag_on_cards: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      priority: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      terms: { type: Sequelize.TEXT, allowNull: true },
      // 'draft' | 'active' | 'paused' | 'archived' — the agency's own toggle.
      // Whether a campaign is actually usable right now also depends on
      // start_at/end_at — see services/discounts.service.ts isCampaignUsable,
      // the single place that combines both into an effective status.
      status: { type: Sequelize.STRING(10), allowNull: false, defaultValue: "draft" },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
    });

    await queryInterface.addIndex("campaigns", ["acenta_id", "status"], { name: "campaigns_acenta_status_idx" });
    await queryInterface.addIndex("campaigns", ["acenta_id", "show_on_public_site", "start_at", "end_at"], {
      name: "campaigns_acenta_public_window_idx",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("campaigns");
  },
};
