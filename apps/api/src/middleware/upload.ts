import fs from "fs";
import path from "path";
import multer from "multer";

export const UPLOADS_DIR = path.resolve(__dirname, "../../public/uploads");

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
export const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024;

/**
 * Buffers the upload in memory rather than writing straight to disk. The
 * client-declared MIME type is checked here only as a cheap, spoofable
 * first-pass filter — the authoritative check is the magic-byte signature
 * read from the buffer in the controller, after which (and only then) the
 * file is written to disk under a server-generated name and extension.
 */
export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      callback(new Error("Sadece JPG, PNG, WEBP veya GIF görseller yüklenebilir."));
      return;
    }
    callback(null, true);
  },
});
