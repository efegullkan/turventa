"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("bookings", "reference", {
      type: Sequelize.STRING(20),
      allowNull: true,
    });
    await queryInterface.addColumn("bookings", "source", {
      type: Sequelize.STRING(20),
      allowNull: false,
      defaultValue: "dashboard",
    });
    await queryInterface.addColumn("bookings", "adult_count", {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
    await queryInterface.addColumn("bookings", "child_count", {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
    await queryInterface.addColumn("bookings", "notes", {
      type: Sequelize.TEXT,
      allowNull: true,
    });

    // Backfill existing rows (created before this column existed) with a
    // generated unique reference so the column can become NOT NULL + unique.
    await queryInterface.sequelize.query(`
      UPDATE bookings
      SET reference = 'TRV-' || upper(substr(md5(random()::text || id::text), 1, 8))
      WHERE reference IS NULL
    `);

    await queryInterface.changeColumn("bookings", "reference", {
      type: Sequelize.STRING(20),
      allowNull: false,
    });
    await queryInterface.addIndex("bookings", ["reference"], { unique: true });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex("bookings", ["reference"]);
    await queryInterface.removeColumn("bookings", "reference");
    await queryInterface.removeColumn("bookings", "source");
    await queryInterface.removeColumn("bookings", "adult_count");
    await queryInterface.removeColumn("bookings", "child_count");
    await queryInterface.removeColumn("bookings", "notes");
  },
};
