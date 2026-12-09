"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("tours", "gallery_images", {
      type: Sequelize.JSONB,
      allowNull: true,
    });
    await queryInterface.addColumn("tours", "included", {
      type: Sequelize.TEXT,
      allowNull: true,
    });
    await queryInterface.addColumn("tours", "excluded", {
      type: Sequelize.TEXT,
      allowNull: true,
    });
    await queryInterface.addColumn("tours", "itinerary", {
      type: Sequelize.TEXT,
      allowNull: true,
    });
    await queryInterface.addColumn("tours", "important_info", {
      type: Sequelize.TEXT,
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("tours", "gallery_images");
    await queryInterface.removeColumn("tours", "included");
    await queryInterface.removeColumn("tours", "excluded");
    await queryInterface.removeColumn("tours", "itinerary");
    await queryInterface.removeColumn("tours", "important_info");
  },
};
