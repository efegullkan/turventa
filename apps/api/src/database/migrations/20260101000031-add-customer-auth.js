"use strict";

/**
 * Lets a storefront visitor create a real account instead of every booking
 * being anonymous. `password_hash` is nullable on purpose: a Customer row
 * can already exist without one (an agency added them manually from the
 * dashboard, or they booked before this feature shipped) — registering
 * under the same email "claims" that existing row by setting a password on
 * it, rather than creating a duplicate. The unique index on
 * (acenta_id, email) is what makes that claim-by-email logic actually safe
 * at the database level, not just by application convention.
 *
 * `favorite_tours` is scoped the same way every tenant-owned table is here:
 * acenta_id always travels alongside customer_id/tour_id so a query can
 * never cross an agency boundary by filtering on customer_id alone.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("customers", "password_hash", {
      type: Sequelize.STRING(255),
      allowNull: true,
    });

    await queryInterface.sequelize.query(
      `CREATE UNIQUE INDEX customers_acenta_email_unique ON customers (acenta_id, email)`
    );

    await queryInterface.createTable("favorite_tours", {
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
      customer_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "customers", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      tour_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "tours", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("now"),
      },
    });

    await queryInterface.addIndex("favorite_tours", ["acenta_id", "customer_id"]);
    await queryInterface.addIndex("favorite_tours", ["customer_id", "tour_id"], {
      unique: true,
      name: "favorite_tours_customer_tour_unique",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("favorite_tours");
    await queryInterface.sequelize.query(`DROP INDEX IF EXISTS customers_acenta_email_unique`);
    await queryInterface.removeColumn("customers", "password_hash");
  },
};
