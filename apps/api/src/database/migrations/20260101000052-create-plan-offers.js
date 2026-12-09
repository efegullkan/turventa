"use strict";

/**
 * Special pricing. A plan_offer is a discount an admin creates:
 *  - with a CODE it can be handed to anyone ("ANADOLU25") and typed in when
 *    signing up or on the plan page;
 *  - without a code and bound to one agency (acenta_id) it is a private price
 *    set for that customer.
 * When an agency takes an offer, what it got is copied onto its subscription
 * (offer_* columns) so later edits of the offer never change a price already
 * granted.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("plan_offers", {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      code: { type: Sequelize.STRING(40), allowNull: true },
      name: { type: Sequelize.STRING(120), allowNull: false },
      package_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "packages", key: "id" },
        onDelete: "CASCADE",
      },
      acenta_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "agencies", key: "id" },
        onDelete: "CASCADE",
      },
      discount_type: { type: Sequelize.STRING(12), allowNull: false },
      discount_value: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      duration_months: { type: Sequelize.INTEGER, allowNull: true },
      max_redemptions: { type: Sequelize.INTEGER, allowNull: true },
      redeemed_count: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      expires_at: { type: Sequelize.DATE, allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      note: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("now") },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("now") },
    });
    await queryInterface.sequelize.query(
      "CREATE UNIQUE INDEX plan_offers_code_unique ON plan_offers (UPPER(code)) WHERE code IS NOT NULL"
    );
    await queryInterface.addIndex("plan_offers", ["acenta_id"]);

    await queryInterface.addColumn("subscriptions", "offer_id", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "plan_offers", key: "id" },
      onDelete: "SET NULL",
    });
    await queryInterface.addColumn("subscriptions", "offer_name", { type: Sequelize.STRING(120), allowNull: true });
    await queryInterface.addColumn("subscriptions", "offer_discount_type", { type: Sequelize.STRING(12), allowNull: true });
    await queryInterface.addColumn("subscriptions", "offer_discount_value", { type: Sequelize.DECIMAL(10, 2), allowNull: true });
    await queryInterface.addColumn("subscriptions", "offer_package_id", { type: Sequelize.UUID, allowNull: true });
    await queryInterface.addColumn("subscriptions", "offer_ends_at", { type: Sequelize.DATE, allowNull: true });
  },

  async down(queryInterface) {
    for (const column of ["offer_ends_at", "offer_package_id", "offer_discount_value", "offer_discount_type", "offer_name", "offer_id"]) {
      await queryInterface.removeColumn("subscriptions", column);
    }
    await queryInterface.dropTable("plan_offers");
  },
};
