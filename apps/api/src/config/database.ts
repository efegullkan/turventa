import { Sequelize } from "sequelize";
import { env, isProduction } from "./env";

export const sequelize = new Sequelize(env.databaseUrl, {
  dialect: "postgres",
  logging: isProduction ? false : console.log,
  define: {
    underscored: true,
    timestamps: true,
  },
});
