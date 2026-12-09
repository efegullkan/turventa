"use strict";

/**
 * Per-agency SEO title/description for each of the four system pages.
 * Tour pages already have their own title/description (tour.name /
 * tour.shortDescription) and aren't duplicated here.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("website_page_meta", {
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
      page_type: {
        type: Sequelize.STRING(20),
        allowNull: false,
      },
      seo_title: {
        type: Sequelize.STRING(70),
        allowNull: true,
      },
      seo_description: {
        type: Sequelize.STRING(200),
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

    await queryInterface.addIndex("website_page_meta", ["acenta_id", "page_type"], { unique: true });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("website_page_meta");
  },
};
