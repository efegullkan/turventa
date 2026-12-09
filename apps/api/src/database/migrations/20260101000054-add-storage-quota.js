"use strict";

const fs = require("fs");
const path = require("path");

/**
 * Storage allowance per agency.
 *  - packages.max_storage_mb: what a plan includes (NULL = unlimited).
 *  - agencies.storage_quota_mb: a platform admin's override for one agency
 *    (NULL = follow the plan).
 *  - assets.size_bytes: the size of every uploaded file, which is what usage is
 *    summed from. Files uploaded before this migration are measured from disk.
 */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("packages", "max_storage_mb", { type: Sequelize.INTEGER, allowNull: true, defaultValue: 500 });
    await queryInterface.addColumn("agencies", "storage_quota_mb", { type: Sequelize.INTEGER, allowNull: true });
    await queryInterface.addColumn("assets", "size_bytes", { type: Sequelize.BIGINT, allowNull: false, defaultValue: 0 });

    // The three standard plans get graduated allowances; admins can change them any time.
    for (const [id, mb] of [
      ["a1a2a3a4-0001-4000-8000-000000000001", 500],
      ["a1a2a3a4-0002-4000-8000-000000000002", 2048],
      ["a1a2a3a4-0003-4000-8000-000000000003", 5120],
    ]) {
      await queryInterface.sequelize.query("UPDATE packages SET max_storage_mb = :mb WHERE id = :id", { replacements: { mb, id } });
    }

    // Measure the files that already exist.
    const uploadsDir = path.resolve(__dirname, "../../../public/uploads");
    const [assets] = await queryInterface.sequelize.query("SELECT id, url FROM assets");
    for (const asset of assets) {
      const match = /\/uploads\/([A-Za-z0-9._-]+)$/.exec(asset.url);
      if (!match) continue;
      try {
        const { size } = fs.statSync(path.join(uploadsDir, match[1]));
        await queryInterface.sequelize.query("UPDATE assets SET size_bytes = :size WHERE id = :id", { replacements: { size, id: asset.id } });
      } catch {
        // file is gone from disk: it counts as 0
      }
    }
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("assets", "size_bytes");
    await queryInterface.removeColumn("agencies", "storage_quota_mb");
    await queryInterface.removeColumn("packages", "max_storage_mb");
  },
};
