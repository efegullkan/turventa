const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../../../../.env") });

const databaseUrl =
  process.env.DATABASE_URL ?? "postgres://turventa:turventa@localhost:5432/turventa_dev";

const base = {
  url: databaseUrl,
  dialect: "postgres",
  define: {
    underscored: true,
    timestamps: true,
  },
};

module.exports = {
  development: base,
  test: base,
  production: { ...base, logging: false },
};
