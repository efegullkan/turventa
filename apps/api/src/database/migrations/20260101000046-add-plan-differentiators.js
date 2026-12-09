"use strict";

/**
 * More levers that differ between plans than just tours and users: how many
 * campaigns and blog posts an agency may have (NULL = unlimited, like the
 * existing limits) and, as `features` flags, access to the Premium /
 * Adventure design directions and to the advanced reports. A flag that is
 * missing or true means "included", so packages created before this
 * migration — or by an admin who never touches the new switches — keep
 * everything; only an explicit `false` locks a feature.
 *
 * The three seeded plans get sensible values here; admins can change them
 * afterwards from /admin/paketler.
 */

const STARTER_ID = "a1a2a3a4-0001-4000-8000-000000000001";
const PRO_ID = "a1a2a3a4-0002-4000-8000-000000000002";
const ENTERPRISE_ID = "a1a2a3a4-0003-4000-8000-000000000003";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("packages", "max_campaigns", { type: Sequelize.INTEGER, allowNull: true });
    await queryInterface.addColumn("packages", "max_blog_posts", { type: Sequelize.INTEGER, allowNull: true });

    const set = (id, campaigns, posts, features) =>
      queryInterface.sequelize.query(
        `UPDATE packages
            SET max_campaigns = :campaigns,
                max_blog_posts = :posts,
                features = features || CAST(:features AS jsonb)
          WHERE id = :id`,
        { replacements: { id, campaigns, posts, features: JSON.stringify(features) } }
      );

    await set(STARTER_ID, 2, 5, { premiumDesigns: false, advancedReports: false });
    await set(PRO_ID, 15, 50, { premiumDesigns: true, advancedReports: true });
    await set(ENTERPRISE_ID, null, null, { premiumDesigns: true, advancedReports: true });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("packages", "max_blog_posts");
    await queryInterface.removeColumn("packages", "max_campaigns");
  },
};
