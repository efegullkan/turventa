"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("tour_departures", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      tour_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "tours", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      start_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      end_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      capacity: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      adult_price: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
      },
      child_price: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM("active", "inactive"),
        allowNull: false,
        defaultValue: "active",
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

    await queryInterface.addIndex("tour_departures", ["tour_id"]);
    await queryInterface.addIndex("tour_departures", ["tour_id", "status"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("tour_departures");
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_tour_departures_status";');
  },
};
