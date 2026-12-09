"use strict";

/**
 * More plan levers: blog management, the departure calendar, answering
 * reviews, and removing the "made with Turventa" line. As with the earlier
 * flags, a missing or true value means included and only an explicit false
 * locks — except removeBranding, which is off unless explicitly true.
 *
 * Başlangıç: none of the four. Profesyonel: blog, calendar, review replies.
 * Kurumsal: all four. Başlangıç's blog post limit becomes 0 since blog
 * management is locked there. Only the three seeded plans are touched.
 */

const STARTER_ID = "a1a2a3a4-0001-4000-8000-000000000001";
const PRO_ID = "a1a2a3a4-0002-4000-8000-000000000002";
const ENTERPRISE_ID = "a1a2a3a4-0003-4000-8000-000000000003";

async function set(queryInterface, id, features) {
  await queryInterface.sequelize.query(
    "UPDATE packages SET features = features || CAST(:features AS jsonb), updated_at = now() WHERE id = :id",
    { replacements: { id, features: JSON.stringify(features) } }
  );
}

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await set(queryInterface, STARTER_ID, { blog: false, calendar: false, reviewReplies: false, removeBranding: false });
    await set(queryInterface, PRO_ID, { blog: true, calendar: true, reviewReplies: true, removeBranding: false });
    await set(queryInterface, ENTERPRISE_ID, { blog: true, calendar: true, reviewReplies: true, removeBranding: true });
    await queryInterface.sequelize.query("UPDATE packages SET max_blog_posts = 0 WHERE id = :id", { replacements: { id: STARTER_ID } });
  },

  async down(queryInterface) {
    for (const id of [STARTER_ID, PRO_ID, ENTERPRISE_ID]) {
      await queryInterface.sequelize.query(
        "UPDATE packages SET features = features - 'blog' - 'calendar' - 'reviewReplies' - 'removeBranding' WHERE id = :id",
        { replacements: { id } }
      );
    }
    await queryInterface.sequelize.query("UPDATE packages SET max_blog_posts = 5 WHERE id = :id", { replacements: { id: STARTER_ID } });
  },
};
