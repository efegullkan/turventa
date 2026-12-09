import { ALL_PERMISSIONS, normalizePermissions, type PermissionKey } from "@turventa/shared";
import type { UserRole } from "../models/user.model";

/** The agency's main manager (role "admin") holds every permission by
 * definition; staff ("member") users hold exactly what was granted. */
export function effectivePermissions(user: { role: UserRole; permissions: unknown }): PermissionKey[] {
  if (user.role === "admin") return [...ALL_PERMISSIONS];
  return normalizePermissions(user.permissions);
}
