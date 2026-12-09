"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("customer_tasks", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      acenta_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "agencies", key: "id" },
        onDelete: "CASCADE",
      },
      customer_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "customers", key: "id" },
        onDelete: "CASCADE",
      },
      title: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      due_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      priority: {
        type: Sequelize.STRING(10),
        allowNull: false,
        defaultValue: "normal",
      },
      status: {
        type: Sequelize.STRING(15),
        allowNull: false,
        defaultValue: "pending",
      },
      created_by_user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "users", key: "id" },
        onDelete: "CASCADE",
      },
      completed_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.addIndex("customer_tasks", ["acenta_id", "status", "due_at"], {
      name: "customer_tasks_acenta_status_due_idx",
    });
    await queryInterface.addIndex("customer_tasks", ["acenta_id", "customer_id"], {
      name: "customer_tasks_acenta_customer_idx",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("customer_tasks");
  },
};
