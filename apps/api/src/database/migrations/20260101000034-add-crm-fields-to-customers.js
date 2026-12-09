"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("customers", "city", {
      type: Sequelize.STRING(100),
      allowNull: true,
    });

    // Null means "unknown" — set only at Customer.create() time going
    // forward (dashboard = 'manual', self-service portal registration =
    // 'website'); every pre-existing row stays null rather than guessing.
    await queryInterface.addColumn("customers", "source", {
      type: Sequelize.STRING(30),
      allowNull: true,
    });

    await queryInterface.addColumn("customers", "tags", {
      type: Sequelize.ARRAY(Sequelize.STRING),
      allowNull: false,
      defaultValue: [],
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("customers", "tags");
    await queryInterface.removeColumn("customers", "source");
    await queryInterface.removeColumn("customers", "city");
  },
};
