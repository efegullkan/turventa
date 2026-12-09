"use strict";

/**
 * Shared table for both blog domains: an agency's own blog categories
 * (scope="agency", acenta_id set) and TURVENTA's corporate blog categories
 * (scope="platform", acenta_id null). Slugs only need to be unique within
 * their own scope/owner — the partial/expression unique index below treats
 * every platform row as sharing one bucket (acenta_id is null for all of
 * them) and every agency as its own bucket.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("blog_categories", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      scope: {
        type: Sequelize.STRING(10),
        allowNull: false,
      },
      acenta_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "agencies", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      name: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      slug: {
        type: Sequelize.STRING(120),
        allowNull: false,
      },
      description: {
        type: Sequelize.STRING(300),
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

    await queryInterface.sequelize.query(
      `CREATE UNIQUE INDEX blog_categories_owner_slug_unique
       ON blog_categories (COALESCE(acenta_id, '00000000-0000-0000-0000-000000000000'::uuid), slug)`
    );
    await queryInterface.addIndex("blog_categories", ["scope", "acenta_id"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("blog_categories");
  },
};
