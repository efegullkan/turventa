import { Package } from "../models";
import type { PackageFeatures } from "../models/package.model";
import type { SuperAdmin } from "../models/super-admin.model";
import { AppError } from "../utils/app-error";
import { recordAuditLog } from "./audit-log.service";

export interface PackageInput {
  name: string;
  description: string | null;
  monthlyPrice: number;
  yearlyPrice: number;
  currency: string;
  maxTours: number | null;
  maxUsers: number | null;
  maxCampaigns: number | null;
  maxBlogPosts: number | null;
  /** Storage included in MB; null = unlimited, undefined = leave as is (default 500 on create). */
  maxStorageMb?: number | null;
  customDomainEnabled: boolean;
  features: PackageFeatures;
  isActive: boolean;
}

function validate(input: PackageInput): void {
  if (!input.name.trim()) {
    throw new AppError("Paket adı zorunludur.", 422);
  }
  if (input.monthlyPrice < 0 || input.yearlyPrice < 0) {
    throw new AppError("Fiyatlar negatif olamaz.", 422);
  }
  if (input.maxTours !== null && (!Number.isInteger(input.maxTours) || input.maxTours < 0)) {
    throw new AppError("Geçerli bir maksimum tur sayısı giriniz.", 422);
  }
  if (input.maxUsers !== null && (!Number.isInteger(input.maxUsers) || input.maxUsers < 0)) {
    throw new AppError("Geçerli bir maksimum kullanıcı sayısı giriniz.", 422);
  }
  if (input.maxCampaigns !== null && (!Number.isInteger(input.maxCampaigns) || input.maxCampaigns < 0)) {
    throw new AppError("Geçerli bir maksimum kampanya sayısı giriniz.", 422);
  }
  if (input.maxBlogPosts !== null && (!Number.isInteger(input.maxBlogPosts) || input.maxBlogPosts < 0)) {
    throw new AppError("Geçerli bir maksimum blog yazısı sayısı giriniz.", 422);
  }
  if (input.maxStorageMb !== undefined && input.maxStorageMb !== null && (!Number.isInteger(input.maxStorageMb) || input.maxStorageMb < 0)) {
    throw new AppError("Geçerli bir depolama miktarı (MB) giriniz.", 422);
  }
  if (!input.currency.trim()) {
    throw new AppError("Para birimi zorunludur.", 422);
  }
}

export async function listPackages(): Promise<Package[]> {
  return Package.findAll({ order: [["monthlyPrice", "ASC"]] });
}

/** Packages shown on TURVENTA's own public pricing page — active tiers
 * only, cheapest first. Inactive/retired packages stay admin-only. */
export async function listPublicPackages(): Promise<Package[]> {
  return Package.findAll({ where: { isActive: true }, order: [["monthlyPrice", "ASC"]] });
}

export async function createPackage(input: PackageInput, admin: SuperAdmin): Promise<Package> {
  validate(input);
  const pkg = await Package.create(input);

  await recordAuditLog({
    admin,
    action: "package.create",
    targetType: "package",
    targetId: pkg.id,
    changes: { name: pkg.name, maxTours: pkg.maxTours, maxUsers: pkg.maxUsers },
  });

  return pkg;
}

export async function updatePackage(
  packageId: string,
  input: PackageInput,
  admin: SuperAdmin
): Promise<Package> {
  validate(input);
  const pkg = await Package.findByPk(packageId);
  if (!pkg) {
    throw new AppError("Paket bulunamadı.", 404);
  }

  const before = {
    name: pkg.name,
    monthlyPrice: Number(pkg.monthlyPrice),
    maxTours: pkg.maxTours,
    maxUsers: pkg.maxUsers,
    maxStorageMb: pkg.maxStorageMb,
    isActive: pkg.isActive,
  };

  pkg.name = input.name;
  pkg.description = input.description;
  pkg.monthlyPrice = input.monthlyPrice;
  pkg.yearlyPrice = input.yearlyPrice;
  pkg.currency = input.currency;
  pkg.maxTours = input.maxTours;
  pkg.maxUsers = input.maxUsers;
  pkg.maxCampaigns = input.maxCampaigns;
  pkg.maxBlogPosts = input.maxBlogPosts;
  if (input.maxStorageMb !== undefined) pkg.maxStorageMb = input.maxStorageMb;
  pkg.customDomainEnabled = input.customDomainEnabled;
  pkg.features = input.features;
  pkg.isActive = input.isActive;
  await pkg.save();

  await recordAuditLog({
    admin,
    action: "package.update",
    targetType: "package",
    targetId: pkg.id,
    changes: {
      before,
      after: {
        name: pkg.name,
        monthlyPrice: Number(pkg.monthlyPrice),
        maxTours: pkg.maxTours,
        maxUsers: pkg.maxUsers,
        maxStorageMb: pkg.maxStorageMb,
        isActive: pkg.isActive,
      },
    },
  });

  return pkg;
}
