/**
 * Role & permission model for an agency's dashboard users.
 *
 * - `admin` is the agency's main manager (the account created at
 *   registration). It implicitly holds every permission, including team
 *   management, and can never be edited or removed by anyone else.
 * - `member` is a staff user. It can only use the modules the main manager
 *   explicitly granted, at the level granted (view-only or full).
 *
 * A permission key is `<module>.<level>`. `manage` always implies `view` for
 * modules that have a view level (see `normalizePermissions`). Team
 * management itself is deliberately not a grantable module.
 */

export type PermissionLevel = "view" | "manage";

export const PERMISSION_MODULES = [
  {
    key: "bookings",
    label: "Rezervasyonlar",
    description: "Rezervasyonları, ödemeleri ve talepleri görür; yönetim yetkisiyle durum değiştirir, ödeme ekler.",
    levels: ["view", "manage"],
  },
  {
    key: "tours",
    label: "Turlar ve Kategoriler",
    description: "Turları, kalkış tarihlerini ve tur kategorilerini görür; yönetim yetkisiyle ekler, düzenler, siler.",
    levels: ["view", "manage"],
  },
  {
    key: "customers",
    label: "Müşteriler (CRM)",
    description: "Müşteri kayıtlarını, notları ve görevleri görür; yönetim yetkisiyle düzenler.",
    levels: ["view", "manage"],
  },
  {
    key: "campaigns",
    label: "Kampanyalar",
    description: "Kampanya ve indirim kodlarını görür; yönetim yetkisiyle oluşturur ve düzenler.",
    levels: ["view", "manage"],
  },
  {
    key: "reports",
    label: "Raporlar",
    description: "Satış, müşteri ve kampanya raporlarını görür ve dışa aktarır.",
    levels: ["view"],
  },
  {
    key: "website",
    label: "Web Sitesi",
    description: "Web sitesi tasarımını, sayfalarını, navigasyonunu ve medya kütüphanesini yönetir.",
    levels: ["manage"],
  },
  {
    key: "blog",
    label: "Blog",
    description: "Blog yazılarını, kategorilerini ve etiketlerini yönetir.",
    levels: ["manage"],
  },
  {
    key: "settings",
    label: "Acente Ayarları",
    description: "Acente profil ve iletişim bilgilerini düzenler.",
    levels: ["manage"],
  },
] as const satisfies readonly { key: string; label: string; description: string; levels: readonly PermissionLevel[] }[];

export type PermissionModuleKey = (typeof PERMISSION_MODULES)[number]["key"];

export type PermissionKey = `${PermissionModuleKey}.${PermissionLevel}`;

export interface PermissionModuleDefinition {
  key: PermissionModuleKey;
  label: string;
  description: string;
  levels: readonly PermissionLevel[];
}

export const PERMISSION_MODULE_DEFINITIONS: readonly PermissionModuleDefinition[] = PERMISSION_MODULES;

export const ALL_PERMISSIONS: PermissionKey[] = PERMISSION_MODULE_DEFINITIONS.flatMap((module) =>
  module.levels.map((level) => `${module.key}.${level}` as PermissionKey)
);

const ALL_PERMISSION_SET = new Set<string>(ALL_PERMISSIONS);

export function getPermissionModule(key: string): PermissionModuleDefinition | undefined {
  return PERMISSION_MODULE_DEFINITIONS.find((module) => module.key === key);
}

/** Keeps only known keys, adds the implied `view` for every `manage`, removes
 * duplicates and returns them in the canonical module order — so what is
 * stored (and compared) is always one stable shape. */
export function normalizePermissions(input: unknown): PermissionKey[] {
  if (!Array.isArray(input)) return [];

  const requested = new Set<string>();
  for (const value of input) {
    if (typeof value === "string" && ALL_PERMISSION_SET.has(value)) requested.add(value);
  }

  for (const module of PERMISSION_MODULE_DEFINITIONS) {
    if (module.levels.includes("view") && requested.has(`${module.key}.manage`)) {
      requested.add(`${module.key}.view`);
    }
  }

  return ALL_PERMISSIONS.filter((permission) => requested.has(permission));
}

export function hasPermission(granted: readonly PermissionKey[], required: PermissionKey): boolean {
  return granted.includes(required);
}

export function hasAnyPermission(granted: readonly PermissionKey[], required: readonly PermissionKey[]): boolean {
  return required.some((permission) => granted.includes(permission));
}

/** The level a request needs for a module: reads need `view` (when the module
 * has one), everything else needs `manage`. Modules without a view level
 * (website, blog, settings) need `manage` even to read — there is no
 * read-only version of them. */
export function requiredLevelForMethod(module: PermissionModuleKey, method: string): PermissionLevel {
  const definition = getPermissionModule(module);
  const isRead = method === "GET" || method === "HEAD";
  if (isRead && definition?.levels.includes("view")) return "view";
  if (isRead && !definition?.levels.includes("manage")) return "view";
  return "manage";
}

/** Ready-made starting points for the "add user" form. They only pre-tick
 * the checklist; the main manager can still change every box. */
export const PERMISSION_PRESETS: { key: string; label: string; description: string; permissions: PermissionKey[] }[] = [
  {
    key: "reservation_agent",
    label: "Rezervasyon Sorumlusu",
    description: "Rezervasyon ve müşteri işlemlerini yürütür, turları görüntüler.",
    permissions: ["bookings.manage", "customers.manage", "tours.view"],
  },
  {
    key: "content_editor",
    label: "İçerik Editörü",
    description: "Web sitesi ve blog içeriklerini yönetir, turları görüntüler.",
    permissions: ["website.manage", "blog.manage", "tours.view"],
  },
  {
    key: "sales_marketing",
    label: "Satış ve Pazarlama",
    description: "Kampanyaları yönetir, raporları ve müşterileri görüntüler.",
    permissions: ["campaigns.manage", "reports.view", "customers.view", "tours.view"],
  },
  {
    key: "viewer",
    label: "Sadece Görüntüleme",
    description: "Hiçbir şeyi değiştiremez, yalnızca ilgili ekranları izler.",
    permissions: ["bookings.view", "tours.view", "customers.view", "campaigns.view", "reports.view"],
  },
];

export const MAX_TEAM_PASSWORD_LENGTH = 72;
export const MIN_TEAM_PASSWORD_LENGTH = 8;
