"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("agencies", "logo_url", {
      type: Sequelize.STRING(500),
      allowNull: true,
    });
    await queryInterface.addColumn("agencies", "primary_color", {
      type: Sequelize.STRING(7),
      allowNull: true,
      defaultValue: "#4F6BFF",
    });
    await queryInterface.addColumn("agencies", "secondary_color", {
      type: Sequelize.STRING(7),
      allowNull: true,
      defaultValue: "#172554",
    });
    await queryInterface.addColumn("agencies", "description", {
      type: Sequelize.TEXT,
      allowNull: true,
    });
    await queryInterface.addColumn("agencies", "phone", {
      type: Sequelize.STRING(30),
      allowNull: true,
    });
    await queryInterface.addColumn("agencies", "email", {
      type: Sequelize.STRING(255),
      allowNull: true,
    });
    await queryInterface.addColumn("agencies", "address", {
      type: Sequelize.STRING(300),
      allowNull: true,
    });
    await queryInterface.addColumn("agencies", "instagram_url", {
      type: Sequelize.STRING(300),
      allowNull: true,
    });
    await queryInterface.addColumn("agencies", "facebook_url", {
      type: Sequelize.STRING(300),
      allowNull: true,
    });
    await queryInterface.addColumn("agencies", "website_url", {
      type: Sequelize.STRING(300),
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("agencies", "logo_url");
    await queryInterface.removeColumn("agencies", "primary_color");
    await queryInterface.removeColumn("agencies", "secondary_color");
    await queryInterface.removeColumn("agencies", "description");
    await queryInterface.removeColumn("agencies", "phone");
    await queryInterface.removeColumn("agencies", "email");
    await queryInterface.removeColumn("agencies", "address");
    await queryInterface.removeColumn("agencies", "instagram_url");
    await queryInterface.removeColumn("agencies", "facebook_url");
    await queryInterface.removeColumn("agencies", "website_url");
  },
};
