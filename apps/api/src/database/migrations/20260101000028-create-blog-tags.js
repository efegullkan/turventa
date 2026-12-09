"use strict";

/** Same ownership/uniqueness shape as blog_categories — see that migration's comment. */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("blog_tags", {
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
        type: Sequelize.STRING(60),
        allowNull: false,
      },
      slug: {
        type: Sequelize.STRING(80),
        allowNull: false,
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
      `CREATE UNIQUE INDEX blog_tags_owner_slug_unique
       ON blog_tags (COALESCE(acenta_id, '00000000-0000-0000-0000-000000000000'::uuid), slug)`
    );
    await queryInterface.addIndex("blog_tags", ["scope", "acenta_id"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("blog_tags");
  },
};
