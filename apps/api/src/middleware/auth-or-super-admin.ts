import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "../utils/app-error";
import { SuperAdmin } from "../models";
import { resolveAgencyAuth, type TokenPayload } from "./auth";
import type { SuperAdminAuthPayload } from "../services/super-admin-auth.service";

/**
 * The upload endpoint is the one resource both an agency admin (blog cover
 * images, Website Studio assets, ...) and a platform super-admin (corporate
 * blog cover images) legitimately need — and the underlying
 * validate-and-store logic is identical either way, so rather than forking
 * the whole route this just accepts whichever of the two token shapes is
 * presented and sets the matching `req.auth` / `req.superAdmin`. Downstream
 * code (uploads.controller.ts) only does agency-specific bookkeeping
 * (recordAsset) when `req.auth` ends up set.
 */
export function requireAuthOrSuperAdmin(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    next(new AppError("Yetkilendirme başlığı eksik.", 401));
    return;
  }

  const token = header.slice("Bearer ".length);

  let payload: TokenPayload | SuperAdminAuthPayload;
  try {
    payload = jwt.verify(token, env.jwtSecret) as TokenPayload | SuperAdminAuthPayload;
  } catch {
    next(new AppError("Oturum geçersiz veya süresi dolmuş.", 401));
    return;
  }

  if ("type" in payload && payload.type === "super_admin") {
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
    return;
  }

  resolveAgencyAuth(payload as TokenPayload)
    .then((auth) => {
      req.auth = auth;
      next();
    })
    .catch(next);
}
