"use strict";

/**
 * `scope` + `acenta_id` are the server-side ownership boundary for the
 * whole blog feature: scope="agency" rows always carry the owning agency's
 * id, scope="platform" rows (TURVENTA's own corporate blog) always carry
 * null. Every service query filters by both — never by acenta_id alone —
 * so a platform row can never be mistaken for an agency's own content.
 *
 * `published_at` does double duty: for a "scheduled" post it holds the
 * future publish time, for a "published" post it holds the actual publish
 * time (set once, preserved across later edits). Public visibility is
 * always computed at query time as
 *   status = 'published' OR (status = 'scheduled' AND published_at <= now())
 * rather than depending on anything flipping the row — so a scheduled post
 * becomes visible exactly on time even if nothing ever runs a background
 * job, and a best-effort opportunistic UPDATE (done in the service layer)
 * just keeps the stored status cosmetically in sync for the editors' UI.
 *
 * `previous_slugs` records every slug this post has ever had (besides the
 * current one) so a renamed post's old URL can still resolve — see
 * blog-posts.service.ts's slug-redirect lookup.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("blog_posts", {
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
      author_id: {
        type: Sequelize.UUID,
        allowNull: true,
      },
      category_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "blog_categories", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE",
      },
      title: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      slug: {
        type: Sequelize.STRING(220),
        allowNull: false,
      },
      excerpt: {
        type: Sequelize.STRING(500),
        allowNull: true,
      },
      body: {
        type: Sequelize.TEXT,
        allowNull: false,
        defaultValue: "",
      },
      cover_image_url: {
        type: Sequelize.STRING(500),
        allowNull: true,
      },
      cover_image_alt: {
        type: Sequelize.STRING(200),
        allowNull: true,
      },
      seo_title: {
        type: Sequelize.STRING(70),
        allowNull: true,
      },
      seo_description: {
        type: Sequelize.STRING(200),
        allowNull: true,
      },
      status: {
        type: Sequelize.STRING(12),
        allowNull: false,
        defaultValue: "draft",
      },
      published_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      previous_slugs: {
        type: Sequelize.ARRAY(Sequelize.STRING(220)),
        allowNull: false,
        defaultValue: [],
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
      `CREATE UNIQUE INDEX blog_posts_owner_slug_unique
       ON blog_posts (COALESCE(acenta_id, '00000000-0000-0000-0000-000000000000'::uuid), slug)`
    );
    await queryInterface.addIndex("blog_posts", ["scope", "acenta_id", "status", "published_at"]);
    await queryInterface.addIndex("blog_posts", ["category_id"]);
    await queryInterface.sequelize.query(
      `CREATE INDEX blog_posts_previous_slugs_gin ON blog_posts USING GIN (previous_slugs)`
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("blog_posts");
  },
};
