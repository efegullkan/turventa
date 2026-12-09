"use strict";

/**
 * New list prices for the three default plans: Başlangıç ₺799, Profesyonel
 * ₺1.499 (unchanged), Kurumsal ₺2.499 per month. Yearly prices keep the
 * existing rule of ten months' worth (two months free). Only the three seeded
 * plans are touched; plans an admin created are left alone.
 */

const STARTER_ID = "a1a2a3a4-0001-4000-8000-000000000001";
const PRO_ID = "a1a2a3a4-0002-4000-8000-000000000002";
const ENTERPRISE_ID = "a1a2a3a4-0003-4000-8000-000000000003";

async function setPrice(queryInterface, id, monthly, yearly) {
  await queryInterface.sequelize.query(
    "UPDATE packages SET monthly_price = :monthly, yearly_price = :yearly, updated_at = now() WHERE id = :id",
    { replacements: { id, monthly, yearly } }
  );
}

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await setPrice(queryInterface, STARTER_ID, 799, 7990);
    await setPrice(queryInterface, PRO_ID, 1499, 14990);
    await setPrice(queryInterface, ENTERPRISE_ID, 2499, 24990);
  },

  async down(queryInterface) {
    await setPrice(queryInterface, STARTER_ID, 499, 4990);
    await setPrice(queryInterface, PRO_ID, 1499, 14990);
    await setPrice(queryInterface, ENTERPRISE_ID, 3999, 39990);
  },
};
