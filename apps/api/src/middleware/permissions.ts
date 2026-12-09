import { NextFunction, Request, Response } from "express";
import {
  getPermissionModule,
  hasAnyPermission,
  requiredLevelForMethod,
  type PermissionKey,
  type PermissionModuleKey,
} from "@turventa/shared";
import { AppError } from "../utils/app-error";

const FORBIDDEN_MESSAGE = "Bu işlem için yetkiniz bulunmuyor. Lütfen acente yöneticinizle iletişime geçin.";

/** Runs after `requireAuth`. Passes if the caller holds at least one of the
 * given permissions (the main manager holds them all). */
export function requireAnyPermission(...permissions: PermissionKey[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new AppError("Yetkilendirme başlığı eksik.", 401));
      return;
    }
    if (!hasAnyPermission(req.auth.permissions, permissions)) {
      next(new AppError(FORBIDDEN_MESSAGE, 403));
      return;
    }
    next();
  };
}

/** Module-level guard that derives the needed level from the HTTP method:
 * reads need `view` (or `manage` for modules with no view level), writes
 * need `manage`. `alsoReadableBy` lists other modules whose users need to
 * *read* this one's data to do their own job — e.g. someone who creates
 * bookings must be able to list tours — without being able to change it. */
export function requireModule(module: PermissionModuleKey, options: { alsoReadableBy?: PermissionModuleKey[] } = {}) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new AppError("Yetkilendirme başlığı eksik.", 401));
      return;
    }

    const level = requiredLevelForMethod(module, req.method);
    const allowed: PermissionKey[] = [`${module}.${level}` as PermissionKey];

    if (level === "view") {
      // A `manage` grant always implies view, but modules without a view
      // level only ever carry `manage`.
      if (!getPermissionModule(module)?.levels.includes("view")) allowed.push(`${module}.manage` as PermissionKey);
      for (const other of options.alsoReadableBy ?? []) {
        const definition = getPermissionModule(other);
        if (!definition) continue;
        for (const otherLevel of definition.levels) allowed.push(`${other}.${otherLevel}` as PermissionKey);
      }
    }

    if (!hasAnyPermission(req.auth.permissions, allowed)) {
      next(new AppError(FORBIDDEN_MESSAGE, 403));
      return;
    }
    next();
  };
}

/** Only the agency's main manager (role "admin"). Used for team management
 * and onboarding — things that are never delegable. */
export function requireOwner(req: Request, _res: Response, next: NextFunction): void {
  if (!req.auth) {
    next(new AppError("Yetkilendirme başlığı eksik.", 401));
    return;
  }
  if (req.auth.role !== "admin") {
    next(new AppError("Bu işlem yalnızca ana yönetici tarafından yapılabilir.", 403));
    return;
  }
  next();
}
