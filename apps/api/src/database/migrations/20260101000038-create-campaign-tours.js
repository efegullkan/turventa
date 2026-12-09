"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("campaign_tours", {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      campaign_id: { type: Sequelize.UUID, allowNull: false, references: { model: "campaigns", key: "id" }, onDelete: "CASCADE" },
      tour_id: { type: Sequelize.UUID, allowNull: false, references: { model: "tours", key: "id" }, onDelete: "CASCADE" },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
    });

    await queryInterface.addIndex("campaign_tours", ["campaign_id", "tour_id"], {
      unique: true,
      name: "campaign_tours_unique_pair",
    });
    await queryInterface.addIndex("campaign_tours", ["tour_id"], { name: "campaign_tours_tour_idx" });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("campaign_tours");
  },
};
