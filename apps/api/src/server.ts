import { initMonitoring, reportError } from "./config/monitoring";
import { app } from "./app";
import { env } from "./config/env";
import { sequelize } from "./models";
import { startScheduledJobs } from "./jobs";

initMonitoring();

// A promise nobody caught or an exception outside a request: record it instead of dying silently.
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled rejection:", reason);
  reportError(reason, { kind: "unhandledRejection" });
});
process.on("uncaughtException", (error) => {
  console.error("Uncaught exception:", error);
  reportError(error, { kind: "uncaughtException" });
  process.exit(1);
});

async function start(): Promise<void> {
  try {
    await sequelize.authenticate();
    console.log("Database connection established.");
  } catch (error) {
    console.error("Unable to connect to the database. API will still start.", error);
  }

  // Skipped under the test runner so it never interferes with test isolation.
  if (env.nodeEnv !== "test") startScheduledJobs();

  app.listen(env.port, () => {
    console.log(`TURVENTA API listening on port ${env.port}`);
  });
}

start();
