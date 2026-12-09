"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("blog_post_tags", {
      blog_post_id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        references: { model: "blog_posts", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      blog_tag_id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        references: { model: "blog_tags", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("now"),
      },
    });

    await queryInterface.addIndex("blog_post_tags", ["blog_tag_id"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("blog_post_tags");
  },
};
