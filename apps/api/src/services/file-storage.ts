import { promises as fs } from "fs";
import path from "path";
import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { env } from "../config/env";
import { UPLOADS_DIR } from "../middleware/upload";
import { uploadKeyFromUrl } from "../utils/upload-urls";

/** Where uploaded files live. Two places are supported and chosen by STORAGE_DRIVER:
 *  - "local": the API's own `public/uploads` folder (development, no internet needed);
 *  - "r2": a Cloudflare R2 bucket, reached through its S3-compatible API.
 * Every file is addressed `<origin>/uploads/<name>` either way (see utils/upload-urls.ts),
 * and the rest of the app only ever sees that address. */

export interface FileStorage {
  readonly name: "local" | "r2";
  /** Stores the file and returns the public address it will be served from. */
  put(fileName: string, body: Buffer, contentType: string, requestOrigin: string): Promise<string>;
  /** Removes the file behind a public address this driver owns. Never throws: a file that is already gone is the goal. */
  remove(url: string): Promise<boolean>;
  /** Whether `url` points at this driver's storage. */
  owns(url: string): boolean;
}

/** `otherBase`: an address that belongs to another driver (the R2 bucket), whose files must never be mistaken for local ones. */
export function createLocalStorage(dir: string = UPLOADS_DIR, otherBase?: string): FileStorage {
  const isOther = (url: string) => Boolean(otherBase) && url.startsWith(otherBase!.replace(/\/+$/, "") + "/");
  return {
    name: "local",
    async put(fileName, body, _contentType, requestOrigin) {
      await fs.writeFile(path.join(dir, fileName), body);
      return `${requestOrigin}/uploads/${fileName}`;
    },
    async remove(url) {
      const key = isOther(url) ? null : uploadKeyFromUrl(url);
      if (!key) return false;
      try {
        await fs.unlink(path.join(dir, key.slice("uploads/".length)));
        return true;
      } catch {
        return false;
      }
    },
    owns: (url) => !isOther(url) && uploadKeyFromUrl(url) !== null,
  };
}

export interface R2Settings {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  /** Public address of the bucket, no trailing slash (the r2.dev address, or a custom domain). */
  publicUrl: string;
}

/** The minimal slice of the S3 client the driver needs, so tests can stand in for the network. */
export interface ObjectClient {
  send(command: PutObjectCommand | DeleteObjectCommand): Promise<unknown>;
}

export function createR2Client(settings: R2Settings): S3Client {
  return new S3Client({
    region: "auto",
    endpoint: `https://${settings.accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: settings.accessKeyId, secretAccessKey: settings.secretAccessKey },
    // R2 does not accept the newer default integrity-checksum headers.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
}

export function createR2Storage(settings: R2Settings, client: ObjectClient = createR2Client(settings)): FileStorage {
  const base = settings.publicUrl.replace(/\/+$/, "");
  return {
    name: "r2",
    async put(fileName, body, contentType) {
      await client.send(
        new PutObjectCommand({
          Bucket: settings.bucket,
          Key: `uploads/${fileName}`,
          Body: body,
          ContentType: contentType,
          // File names are random and never reused, so browsers and the CDN may keep them for good.
          CacheControl: "public, max-age=31536000, immutable",
        })
      );
      return `${base}/uploads/${fileName}`;
    },
    async remove(url) {
      const key = this.owns(url) ? uploadKeyFromUrl(url) : null;
      if (!key) return false;
      try {
        await client.send(new DeleteObjectCommand({ Bucket: settings.bucket, Key: key }));
        return true;
      } catch (error) {
        console.error("R2 delete failed:", error);
        return false;
      }
    },
    owns: (url) => url.startsWith(`${base}/uploads/`),
  };
}

let active: FileStorage | null = null;
let secondary: FileStorage | null = null;

/** The driver new uploads go to. */
export function getStorage(): FileStorage {
  if (!active) {
    active = env.storage.driver === "r2" ? createR2Storage(env.storage.r2) : createLocalStorage(UPLOADS_DIR, env.storage.r2.publicUrl || undefined);
  }
  return active;
}

/** Files can be in either place (a mix while moving to R2), so deletes try the other driver too. */
function getOtherStorage(): FileStorage | null {
  if (secondary) return secondary;
  if (env.storage.driver === "r2") secondary = createLocalStorage(UPLOADS_DIR, env.storage.r2.publicUrl);
  else if (env.storage.r2.accountId && env.storage.r2.bucket && env.storage.r2.publicUrl && env.storage.r2.accessKeyId && env.storage.r2.secretAccessKey) secondary = createR2Storage(env.storage.r2);
  return secondary;
}

/** Removes an uploaded file from wherever it lives. */
export async function removeStoredFile(url: string): Promise<void> {
  const primary = getStorage();
  if (primary.owns(url) && (await primary.remove(url))) return;
  const other = getOtherStorage();
  if (other?.owns(url)) await other.remove(url);
}

/** For tests: swap the driver (pass null to go back to the configured one). */
export function setStorageForTests(storage: FileStorage | null): void {
  active = storage;
  secondary = null;
}
