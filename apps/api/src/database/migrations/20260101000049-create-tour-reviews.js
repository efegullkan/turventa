"use strict";

/**
 * Customer reviews of a tour: a 1-5 star rating with an optional title and
 * comment. One review per customer per tour (a customer editing theirs
 * updates the same row). `status` lets the agency hide a review without
 * deleting it; `verified_booking` records whether the customer had a
 * confirmed or completed booking for that tour when they wrote it.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("tour_reviews", {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      acenta_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "agencies", key: "id" },
        onDelete: "CASCADE",
      },
      tour_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "tours", key: "id" },
        onDelete: "CASCADE",
      },
      customer_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "customers", key: "id" },
        onDelete: "CASCADE",
      },
      rating: { type: Sequelize.SMALLINT, allowNull: false },
      title: { type: Sequelize.STRING(120), allowNull: true },
      comment: { type: Sequelize.TEXT, allowNull: true },
      status: { type: Sequelize.STRING(12), allowNull: false, defaultValue: "published" },
      verified_booking: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      agency_reply: { type: Sequelize.TEXT, allowNull: true },
      agency_replied_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("now") },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("now") },
    });
    await queryInterface.addIndex("tour_reviews", ["tour_id", "customer_id"], { unique: true, name: "tour_reviews_tour_customer_unique" });
    await queryInterface.addIndex("tour_reviews", ["tour_id", "status", "created_at"], { name: "tour_reviews_tour_status_idx" });
    await queryInterface.addIndex("tour_reviews", ["acenta_id", "created_at"], { name: "tour_reviews_agency_idx" });
    await queryInterface.sequelize.query(
      "ALTER TABLE tour_reviews ADD CONSTRAINT tour_reviews_rating_range CHECK (rating BETWEEN 1 AND 5)"
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("tour_reviews");
  },
};
