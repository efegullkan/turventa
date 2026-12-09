"use strict";

/**
 * Prospect demo sites: a storefront prepared for an agency that has not signed
 * up yet. Only the branding and the chosen category are stored — the tours,
 * blog posts and photographs come from the built-in catalog for that category
 * (apps/web/lib/demo/catalogs), so a demo needs no tenant data at all.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("demo_sites", {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      slug: { type: Sequelize.STRING(120), allowNull: false, unique: true },
      name: { type: Sequelize.STRING(120), allowNull: false },
      category_id: { type: Sequelize.STRING(40), allowNull: false },
      tagline: { type: Sequelize.STRING(200), allowNull: true },
      description: { type: Sequelize.TEXT, allowNull: true },
      logo_url: { type: Sequelize.TEXT, allowNull: true },
      phone: { type: Sequelize.STRING(40), allowNull: true },
      email: { type: Sequelize.STRING(160), allowNull: true },
      address: { type: Sequelize.STRING(255), allowNull: true },
      city: { type: Sequelize.STRING(80), allowNull: true },
      instagram_url: { type: Sequelize.STRING(255), allowNull: true },
      facebook_url: { type: Sequelize.STRING(255), allowNull: true },
      website_url: { type: Sequelize.STRING(255), allowNull: true },
      primary_color: { type: Sequelize.STRING(7), allowNull: false },
      secondary_color: { type: Sequelize.STRING(7), allowNull: false },
      accent_color: { type: Sequelize.STRING(7), allowNull: false },
      design_direction: { type: Sequelize.STRING(30), allowNull: false },
      note: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("now") },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("now") },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("demo_sites");
  },
};
