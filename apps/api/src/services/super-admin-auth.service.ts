import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { SuperAdmin } from "../models";
import { env } from "../config/env";
import { AppError } from "../utils/app-error";

export interface SuperAdminAuthPayload {
  sub: string;
  type: "super_admin";
}

/** Deliberately shaped nothing like the agency AuthPayload (no acentaId, no
 * agency `role`) — a token minted for an agency user can never pass
 * `payload.type === "super_admin"`, and a super-admin token carries no
 * acentaId an agency-scoped route could even try to read. */
function signToken(admin: SuperAdmin): string {
  return jwt.sign({ sub: admin.id, type: "super_admin" }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  } as jwt.SignOptions);
}

export async function loginSuperAdmin(email: string, password: string) {
  const admin = await SuperAdmin.findOne({ where: { email: email.trim().toLowerCase() } });
  if (!admin || !admin.isActive) {
    throw new AppError("E-posta veya şifre hatalı.", 401);
  }

  const isValid = await bcrypt.compare(password, admin.passwordHash);
  if (!isValid) {
    throw new AppError("E-posta veya şifre hatalı.", 401);
  }

  return { admin, token: signToken(admin) };
}
