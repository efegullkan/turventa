import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, "../../../../.env") });

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function parseTrustProxy(value: string | undefined): number | boolean {
  if (value === undefined || value === "" || value === "false") return false;
  if (value === "true") return true;
  const hops = Number(value);
  return Number.isInteger(hops) && hops >= 0 ? hops : false;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: required("DATABASE_URL"),
  jwtSecret: required("JWT_SECRET"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "7d",
  corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:3000",
  /** Public address of the web app — used to build the links inside emails. */
  webUrl: (process.env.WEB_URL ?? process.env.CORS_ORIGIN ?? "http://localhost:3000").replace(/\/+$/, ""),
  /** Number of reverse proxies in front of the API (1 behind a single load
   * balancer). Without it every visitor shares the proxy's IP for rate limits. */
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
  mail: {
    /** "console" prints emails instead of sending them (development); "resend" sends them for real. */
    provider: process.env.NODE_ENV === "test" ? "console" : (process.env.MAIL_PROVIDER ?? "console"),
    from: process.env.MAIL_FROM ?? "Turventa <no-reply@turventa.local>",
    resendApiKey: process.env.RESEND_API_KEY ?? "",
  },
  /** Where the public contact form is delivered; the form is off while this is empty. */
  supportEmail: process.env.SUPPORT_EMAIL ?? "",
  sentryDsn: process.env.SENTRY_DSN ?? "",
  /** Where uploaded files are kept: "local" (the API's own folder) or "r2" (a Cloudflare R2 bucket). */
  storage: {
    driver: process.env.NODE_ENV === "test" ? "local" : (process.env.STORAGE_DRIVER ?? "local"),
    r2: {
      accountId: process.env.R2_ACCOUNT_ID ?? "",
      accessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
      bucket: process.env.R2_BUCKET ?? "",
      publicUrl: (process.env.R2_PUBLIC_URL ?? "").replace(/\/+$/, ""),
    },
  },
};

/** Names of the R2 settings that are still empty (used by the start-up check and the migration script). */
export function missingR2Settings(): string[] {
  const { r2 } = env.storage;
  return [
    ["R2_ACCOUNT_ID", r2.accountId],
    ["R2_ACCESS_KEY_ID", r2.accessKeyId],
    ["R2_SECRET_ACCESS_KEY", r2.secretAccessKey],
    ["R2_BUCKET", r2.bucket],
    ["R2_PUBLIC_URL", r2.publicUrl],
  ]
    .filter(([, value]) => !value)
    .map(([name]) => name);
}

if (env.storage.driver !== "local" && env.storage.driver !== "r2") {
  throw new Error(`STORAGE_DRIVER must be "local" or "r2", not "${env.storage.driver}".`);
}
if (env.storage.driver === "r2" && missingR2Settings().length > 0) {
  throw new Error(`STORAGE_DRIVER=r2 needs: ${missingR2Settings().join(", ")}.`);
}

export const isProduction = env.nodeEnv === "production";

// A guessable signing secret lets anyone mint valid sessions — refuse to start with one.
if (isProduction) {
  const weak = env.jwtSecret.length < 32 || /replace-with|change-?me|secret$/i.test(env.jwtSecret);
  if (weak) {
    throw new Error("JWT_SECRET is too weak for production: use a random string of at least 32 characters.");
  }
  if (env.mail.provider === "resend" && !env.mail.resendApiKey) {
    throw new Error("MAIL_PROVIDER=resend needs RESEND_API_KEY.");
  }
}
