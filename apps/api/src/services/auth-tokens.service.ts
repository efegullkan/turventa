import crypto from "crypto";
import { Op } from "sequelize";
import { AuthToken } from "../models";
import type { AuthTokenType } from "../models/auth-token.model";

export const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;
export const EMAIL_VERIFY_TTL_MS = 48 * 60 * 60 * 1000;

function hashToken(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

/** Creates a single-use token for `userId` and returns the raw value to put
 * in the emailed link. Any earlier unused token of the same kind stops
 * working, so only the newest link is ever valid. */
export async function issueAuthToken(userId: string, type: AuthTokenType, ttlMs: number): Promise<string> {
  await AuthToken.update({ usedAt: new Date() }, { where: { userId, type, usedAt: null } });
  const raw = crypto.randomBytes(32).toString("hex");
  await AuthToken.create({ userId, type, tokenHash: hashToken(raw), expiresAt: new Date(Date.now() + ttlMs) });
  return raw;
}

/** Spends a token. Returns it only if it exists, is the right kind, hasn't
 * expired and hasn't been used — and marks it used in the same statement, so
 * two simultaneous requests cannot both succeed. */
export async function consumeAuthToken(raw: string, type: AuthTokenType): Promise<AuthToken | null> {
  if (!/^[a-f0-9]{64}$/.test(raw)) return null;
  const [count, rows] = await AuthToken.update(
    { usedAt: new Date() },
    { where: { tokenHash: hashToken(raw), type, usedAt: null, expiresAt: { [Op.gt]: new Date() } }, returning: true }
  );
  return count === 1 ? rows[0] : null;
}

export async function lastIssuedAt(userId: string, type: AuthTokenType): Promise<Date | null> {
  const latest = await AuthToken.findOne({ where: { userId, type }, order: [["createdAt", "DESC"]] });
  return latest?.createdAt ?? null;
}
