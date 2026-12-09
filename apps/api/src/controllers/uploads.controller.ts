import { randomUUID } from "crypto";
import { Request, Response } from "express";
import { sendSuccess } from "../utils/api-response";
import { AppError } from "../utils/app-error";
import { detectImageFormat, IMAGE_EXTENSION_BY_FORMAT } from "../utils/image-signature";
import { recordAsset } from "../services/assets.service";
import { assertFits, deleteStoredFile, getStorageStatus, withStorageLock } from "../services/storage.service";
import { getStorage } from "../services/file-storage";
import { contentTypeFor } from "../utils/upload-urls";

export async function uploadImage(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    throw new AppError("Bir görsel seçiniz.", 422);
  }

  const format = detectImageFormat(req.file.buffer);
  if (!format) {
    throw new AppError(
      "Dosya içeriği geçerli bir JPG, PNG, WEBP veya GIF görseli olarak doğrulanamadı.",
      422
    );
  }

  const filename = `${randomUUID()}${IMAGE_EXTENSION_BY_FORMAT[format]}`;
  const origin = `${req.protocol}://${req.get("host")}`;
  const buffer = req.file.buffer;
  const storage = getStorage();
  const contentType = contentTypeFor(filename);

  // Platform super-admins (e.g. a corporate blog cover) have no agency allowance to spend.
  if (!req.auth) {
    sendSuccess(res, { url: await storage.put(filename, buffer, contentType, origin) }, 201);
    return;
  }

  // An agency's upload must fit its storage allowance. The check, the file and the record
  // that makes it count all happen under one lock on the agency, so a burst of parallel
  // uploads can't slip past the limit, and a file that fails to be recorded is removed again.
  const acentaId = req.auth.acentaId;
  let url: string | null = null;
  try {
    await withStorageLock(acentaId, async (transaction) => {
      assertFits(await getStorageStatus(acentaId, transaction), buffer.length);
      url = await storage.put(filename, buffer, contentType, origin);
      await recordAsset(acentaId, url, req.file!.originalname || filename, buffer.length, transaction);
    });
  } catch (error) {
    if (url) await deleteStoredFile(url);
    throw error;
  }

  sendSuccess(res, { url }, 201);
}

/** What the media library and upload forms show next to the allowance. */
export async function storageUsage(req: Request, res: Response): Promise<void> {
  sendSuccess(res, await getStorageStatus(req.auth!.acentaId));
}
