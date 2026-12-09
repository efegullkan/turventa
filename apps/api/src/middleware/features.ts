import { NextFunction, Request, Response } from "express";
import { assertFeatureEnabled, type GatedFeature } from "../services/subscriptions.service";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/** Refuses the request unless the agency's plan includes `feature`.
 * `writesOnly` lets reading through (existing content stays visible after a
 * downgrade) and blocks only changes. Runs after requireAuth. */
export function requirePlanFeature(feature: GatedFeature, message: string, options: { writesOnly?: boolean } = {}) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (options.writesOnly && SAFE_METHODS.has(req.method)) {
      next();
      return;
    }
    assertFeatureEnabled(req.auth!.acentaId, feature, message).then(() => next(), next);
  };
}
