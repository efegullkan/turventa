"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("analytics_events", {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      acenta_id: { type: Sequelize.UUID, allowNull: false, references: { model: "agencies", key: "id" }, onDelete: "CASCADE" },
      // page_view | tour_view | campaign_view | campaign_click |
      // booking_form_start | discount_code_applied | booking_submit |
      // booking_success — the full allowed set lives in
      // services/analytics.service.ts ALLOWED_CLIENT_EVENT_TYPES /
      // booking_success is server-generated only, never client-submitted.
      type: { type: Sequelize.STRING(30), allowNull: false },
      // Random, first-party, anonymous — generated client-side, carries no
      // PII and is never an auth token. See apps/web/lib/analytics.ts.
      session_id: { type: Sequelize.STRING(100), allowNull: false },
      path: { type: Sequelize.STRING(500), allowNull: true },
      tour_id: { type: Sequelize.UUID, allowNull: true },
      campaign_id: { type: Sequelize.UUID, allowNull: true },
      discount_code_id: { type: Sequelize.UUID, allowNull: true },
      booking_id: { type: Sequelize.UUID, allowNull: true },
      utm_source: { type: Sequelize.STRING(100), allowNull: true },
      utm_medium: { type: Sequelize.STRING(100), allowNull: true },
      utm_campaign: { type: Sequelize.STRING(100), allowNull: true },
      // Client-generated idempotency key — see the unique index below. Not
      // required (older/other callers may omit it), but every event this
      // app's own tracker sends carries one.
      event_id: { type: Sequelize.STRING(60), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
    });

    await queryInterface.addIndex("analytics_events", ["acenta_id", "type", "created_at"], {
      name: "analytics_events_acenta_type_time_idx",
    });
    await queryInterface.addIndex("analytics_events", ["acenta_id", "session_id"], {
      name: "analytics_events_acenta_session_idx",
    });
    await queryInterface.addIndex("analytics_events", ["acenta_id", "campaign_id"], {
      name: "analytics_events_acenta_campaign_idx",
    });
    await queryInterface.addIndex("analytics_events", ["acenta_id", "tour_id"], {
      name: "analytics_events_acenta_tour_idx",
    });
    // Postgres treats NULLs as distinct, so rows without an event_id (the
    // server-generated booking_success events) never collide with each
    // other here — only genuine client-submitted duplicates are blocked.
    await queryInterface.addIndex("analytics_events", ["acenta_id", "event_id"], {
      unique: true,
      name: "analytics_events_acenta_event_unique",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("analytics_events");
  },
};
