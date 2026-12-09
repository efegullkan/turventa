import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "../utils/app-error";
import { SuperAdmin } from "../models";
import type { SuperAdminAuthPayload } from "../services/super-admin-auth.service";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      superAdmin?: SuperAdmin;
    }
  }
}

/**
 * Guards every /api/admin/* route. Separate from requireAuth end to end:
 * different token shape (no acentaId, type==="super_admin"), different
 * table, different req property (`req.superAdmin`, never `req.auth`) — an
 * agency user's token simply doesn't satisfy this middleware, and this
 * middleware never sets `req.auth`, so an admin token can't accidentally
 * pass through an agency-scoped route either.
 *
 * Re-checks the database on every request (unlike requireAuth, which trusts
 * the JWT alone) because this is the platform's highest-privilege role: if
 * an admin account is deactivated, that must take effect immediately, not
 * only once their existing token happens to expire.
 */
export function requireSuperAdmin(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    next(new AppError("Yetkilendirme başlığı eksik.", 401));
    return;
  }

  const token = header.slice("Bearer ".length);

  let payload: SuperAdminAuthPayload;
  try {
    payload = jwt.verify(token, env.jwtSecret) as SuperAdminAuthPayload;
  } catch {
    next(new AppError("Oturum geçersiz veya süresi dolmuş.", 401));
    return;
  }

  if (payload.type !== "super_admin") {
    next(new AppError("Bu işlem için yetkiniz yok.", 403));
    return;
  }

  SuperAdmin.findByPk(payload.sub)
    .then((admin) => {
      if (!admin || !admin.isActive) {
        next(new AppError("Oturum geçersiz veya süresi dolmuş.", 401));
        return;
      }
      req.superAdmin = admin;
      next();
    })
    .catch(next);
}
