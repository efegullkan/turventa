import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "../utils/app-error";
import { findPublicBySlug } from "../services/agencies.service";

/** `scope: "customer"` is what tells this apart from an agency User's JWT —
 * both are signed with the same secret, so without a discriminator a
 * dashboard session token would otherwise pass signature verification here
 * too. Never trust the shape alone; always check the scope explicitly. */
export interface CustomerAuthPayload {
  sub: string;
  acentaId: string;
  scope: "customer";
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      customerAuth?: CustomerAuthPayload;
    }
  }
}

/**
 * Verifies a customer's JWT, then cross-checks it against the `:agencySlug`
 * in the URL — the token's acentaId is the only thing ever used for actual
 * data queries, but a mismatch here means a token minted for one agency is
 * being replayed against a different agency's storefront, which should
 * never be allowed to even reach the controller. This is the tenant
 * isolation boundary for every customer-facing account route.
 */
export function requireCustomerAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    next(new AppError("Giriş yapmanız gerekiyor.", 401));
    return;
  }

  const token = header.slice("Bearer ".length);

  let payload: CustomerAuthPayload;
  try {
    payload = jwt.verify(token, env.jwtSecret) as CustomerAuthPayload;
  } catch {
    next(new AppError("Oturum geçersiz veya süresi dolmuş.", 401));
    return;
  }

  if (payload.scope !== "customer") {
    next(new AppError("Oturum geçersiz.", 401));
    return;
  }

  const agencySlug = req.params.agencySlug;

  findPublicBySlug(agencySlug)
    .then((agency) => {
      if (!agency || agency.id !== payload.acentaId) {
        next(new AppError("Oturum bu acente için geçerli değil.", 401));
        return;
      }
      req.customerAuth = payload;
      next();
    })
    .catch(next);
}
