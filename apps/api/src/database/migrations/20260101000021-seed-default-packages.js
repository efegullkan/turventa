"use strict";

/**
 * Starter packages — editable reference data, not fixed business pricing.
 * Seeded as a migration (not a seeder) so it's tracked and guaranteed to run
 * exactly once, since the enforcement logic (tour/user limits) depends on
 * at least one active package existing. A platform admin can freely rename,
 * re-price or deactivate these afterwards from /admin/paketler.
 */

const STARTER_ID = "a1a2a3a4-0001-4000-8000-000000000001";
const PRO_ID = "a1a2a3a4-0002-4000-8000-000000000002";
const ENTERPRISE_ID = "a1a2a3a4-0003-4000-8000-000000000003";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    await queryInterface.bulkInsert("packages", [
      {
        id: STARTER_ID,
        name: "Başlangıç",
        description: "Yeni başlayan acenteler için temel özellikler.",
        monthly_price: 499,
        yearly_price: 4990,
        currency: "TRY",
        max_tours: 10,
        max_users: 2,
        custom_domain_enabled: false,
        features: JSON.stringify({ reporting: true }),
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: PRO_ID,
        name: "Profesyonel",
        description: "Büyüyen acenteler için genişletilmiş limitler ve raporlama.",
        monthly_price: 1499,
        yearly_price: 14990,
        currency: "TRY",
        max_tours: 50,
        max_users: 10,
        custom_domain_enabled: true,
        features: JSON.stringify({ reporting: true }),
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: ENTERPRISE_ID,
        name: "Kurumsal",
        description: "Limitsiz tur ve kullanıcı ile kurumsal acenteler için.",
        monthly_price: 3999,
        yearly_price: 39990,
        currency: "TRY",
        max_tours: null,
        max_users: null,
        custom_domain_enabled: true,
        features: JSON.stringify({ reporting: true }),
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("packages", {
      id: [STARTER_ID, PRO_ID, ENTERPRISE_ID],
    });
  },
};
