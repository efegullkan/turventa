import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { PermissionKey } from "@turventa/shared";
import { env } from "../config/env";
import { AppError } from "../utils/app-error";
import { effectivePermissions } from "../utils/permissions";
import { UserRole } from "../models/user.model";
import { Agency, Subscription, User } from "../models";
import { isSubscriptionLapsed } from "../utils/subscription-lapse";

export const READ_ONLY_MESSAGE =
  "Aboneliğinizin süresi dolduğu için hesabınız salt okunur modda. Verilerinizi görüntüleyebilirsiniz; değişiklik yapmak için planınızı yenileyin.";

/** Calls that stay open on a lapsed account: signing in/out and changing the
 * password, the plan page itself (including closing the account), and
 * marking notifications read. Everything else that writes is refused. */
const READ_ONLY_EXEMPT_PREFIXES = ["/api/auth/", "/api/billing", "/api/notifications"];
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/** What is signed into the JWT — identity only. Anything that can change
 * after login (role, permissions, active flag) is re-read from the database
 * on every request instead, see `resolveAgencyAuth`. */
export interface TokenPayload {
  sub: string;
  acentaId: string;
  role: UserRole;
  /** User.tokenVersion at sign-in; absent on sessions issued before it existed (= 0). */
  tv?: number;
}

export interface AuthPayload {
  sub: string;
  acentaId: string;
  role: UserRole;
  permissions: PermissionKey[];
  /** The subscription has run out: the account can look but not change. */
  readOnly: boolean;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthPayload;
    }
  }
}

/**
 * Turns a verified token into the caller's *current* access: confirms the
 * agency hasn't been suspended and the user still exists and is active, and
 * loads the role and permissions as they are right now. Doing this on every
 * request (not trusting what was baked into the token) means a platform
 * suspension, a deactivated or deleted staff user, or a permission the main
 * manager just revoked all take effect immediately for already-logged-in
 * sessions — not only the next time someone logs in.
 */
export async function resolveAgencyAuth(payload: TokenPayload): Promise<AuthPayload> {
  const [agency, user, subscription] = await Promise.all([
    Agency.findByPk(payload.acentaId, { attributes: ["id", "status"] }),
    User.findByPk(payload.sub, { attributes: ["id", "acentaId", "role", "permissions", "isActive", "tokenVersion"] }),
    Subscription.findOne({ where: { acentaId: payload.acentaId }, attributes: ["status", "trialEndsAt", "currentPeriodEnd"] }),
  ]);

  if (!agency) {
    // Deleted account: its old tokens must read as "signed out", not "suspended".
    throw new AppError("Oturum geçersiz veya süresi dolmuş.", 401);
  }
  if (agency.status === "suspended") {
    throw new AppError("Acente hesabı askıya alınmış. Lütfen acenteniz ile iletişime geçin.", 403);
  }
  if (!user || user.acentaId !== payload.acentaId) {
    throw new AppError("Oturum geçersiz veya süresi dolmuş.", 401);
  }
  if ((payload.tv ?? 0) !== user.tokenVersion) {
    // The password was changed or reset since this session was created.
    throw new AppError("Oturum geçersiz veya süresi dolmuş.", 401);
  }
  if (!user.isActive) {
    throw new AppError("Hesabınız devre dışı bırakıldı. Lütfen acente yöneticinizle iletişime geçin.", 403);
  }

  return {
    sub: user.id,
    acentaId: user.acentaId,
    role: user.role,
    permissions: effectivePermissions(user),
    readOnly: isSubscriptionLapsed(subscription),
  };
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    next(new AppError("Yetkilendirme başlığı eksik.", 401));
    return;
  }

  const token = header.slice("Bearer ".length);

  let payload: TokenPayload;
  try {
    payload = jwt.verify(token, env.jwtSecret) as TokenPayload;
  } catch {
    next(new AppError("Oturum geçersiz veya süresi dolmuş.", 401));
    return;
  }

  resolveAgencyAuth(payload)
    .then((auth) => {
      req.auth = auth;
      if (auth.readOnly && !SAFE_METHODS.has(req.method)) {
        const path = req.originalUrl.split("?")[0];
        if (!READ_ONLY_EXEMPT_PREFIXES.some((prefix) => path.startsWith(prefix))) {
          // 402: the request was fine, the account just needs renewing.
          throw new AppError(READ_ONLY_MESSAGE, 402);
        }
      }
      next();
    })
    .catch(next);
}
