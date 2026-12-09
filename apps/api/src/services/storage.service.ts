import { QueryTypes, Transaction } from "sequelize";
import { sequelize } from "../config/database";
import { Agency, Package, Subscription } from "../models";
import { removeStoredFile } from "./file-storage";
import { AppError } from "../utils/app-error";

/** What an agency may keep on the platform: every file it uploaded, summed from the
 * size recorded when each was stored. The allowance is the agency's own override
 * when the platform team set one, otherwise the plan's, otherwise the platform
 * default. A limit of null is unlimited. */

export const DEFAULT_STORAGE_MB = 500;
const MB = 1024 * 1024;

export type StorageQuotaSource = "agency" | "plan" | "default";

export interface StorageStatus {
  usedBytes: number;
  /** null = unlimited. */
  limitBytes: number | null;
  source: StorageQuotaSource;
  /** What the plan alone would give, so an override can be shown next to it. */
  planLimitMb: number | null;
  /** The platform team's override for this agency, in MB. */
  overrideMb: number | null;
}

export function formatMb(bytes: number): string {
  const mb = bytes / MB;
  if (mb >= 1024) return `${(mb / 1024).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} GB`;
  return `${mb.toLocaleString("tr-TR", { maximumFractionDigits: mb >= 10 ? 0 : 1 })} MB`;
}

export async function getStorageUsedBytes(acentaId: string, transaction?: Transaction): Promise<number> {
  const [row] = await sequelize.query<{ total: string | null }>("SELECT COALESCE(SUM(size_bytes), 0) AS total FROM assets WHERE acenta_id = :id", {
    replacements: { id: acentaId },
    type: QueryTypes.SELECT,
    transaction,
  });
  return Number(row?.total ?? 0);
}

export async function getStorageStatus(acentaId: string, transaction?: Transaction): Promise<StorageStatus> {
  // One after another: inside a transaction everything shares a single connection.
  const agency = await Agency.findByPk(acentaId, { attributes: ["id", "storageQuotaMb"], transaction });
  const subscription = await Subscription.findOne({ where: { acentaId }, include: [{ model: Package, as: "package", attributes: ["id", "maxStorageMb"] }], transaction });
  const usedBytes = await getStorageUsedBytes(acentaId, transaction);
  const pkg = (subscription as (Subscription & { package?: Package }) | null)?.package ?? null;
  const planLimitMb = pkg ? pkg.maxStorageMb : DEFAULT_STORAGE_MB;

  if (agency?.storageQuotaMb !== null && agency?.storageQuotaMb !== undefined) {
    return { usedBytes, limitBytes: agency.storageQuotaMb * MB, source: "agency", planLimitMb, overrideMb: agency.storageQuotaMb };
  }
  return { usedBytes, limitBytes: planLimitMb === null ? null : planLimitMb * MB, source: pkg ? "plan" : "default", planLimitMb, overrideMb: null };
}

/** Throws a 413 telling the agency, in plain words, to contact Turventa when `incomingBytes` won't fit. */
export function assertFits(status: StorageStatus, incomingBytes: number): void {
  if (status.limitBytes === null) return;
  if (status.usedBytes + incomingBytes > status.limitBytes) {
    const remaining = Math.max(0, status.limitBytes - status.usedBytes);
    throw new AppError(
      `Depolama alanınız doldu: ${formatMb(status.usedBytes)} / ${formatMb(status.limitBytes)} kullanılıyor ve bu dosya (${formatMb(incomingBytes)}) sığmıyor` +
        `${remaining > 0 ? ` (kalan ${formatMb(remaining)})` : ""}. Kullanmadığınız görselleri Medya Kütüphanesi'nden silebilir ya da daha fazla alan için lütfen Turventa ile iletişime geçebilirsiniz.`,
      413
    );
  }
}

/** Runs `work` with the agency row locked, so two uploads at the same moment can't both squeeze past the limit. */
export async function withStorageLock<T>(acentaId: string, work: (transaction: Transaction) => Promise<T>): Promise<T> {
  return sequelize.transaction(async (transaction) => {
    await Agency.findByPk(acentaId, { transaction, lock: transaction.LOCK.UPDATE });
    return work(transaction);
  });
}

/* ── the files themselves ──────────────────────────────────────────── */

/** Removes an uploaded file from wherever it lives (local disk or R2). Never throws. */
export const deleteStoredFile = removeStoredFile;
