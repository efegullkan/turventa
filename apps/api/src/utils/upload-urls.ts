/** Everything an uploaded file's address looks like, in one place: the files are
 * always served from `<origin>/uploads/<name>` — the API's own disk in development,
 * the R2 bucket's public address once the files live there. Only the origin ever
 * changes, so moving between the two (or to a custom domain later) is a rewrite of
 * that one part. */

export const UPLOADS_PATH = "/uploads/";

/** The origin-plus-path part of any uploaded-file address, in a form both JavaScript
 * and PostgreSQL (regexp_replace) read the same way. */
export const UPLOAD_URL_PREFIX_PATTERN = `https?://[^/"\\s\\\\]+${UPLOADS_PATH}`;

/** Rewrites every uploaded-file address in `text` to start with `baseUrl` (no trailing slash). */
export function rewriteUploadOrigin(text: string, baseUrl: string): string {
  return text.replace(new RegExp(UPLOAD_URL_PREFIX_PATTERN, "g"), `${baseUrl.replace(/\/+$/, "")}${UPLOADS_PATH}`);
}

/** The file names an arbitrary piece of text (a column value, a JSON document) refers to. */
export function referencedUploadNames(text: string): string[] {
  const names = new Set<string>();
  for (const match of text.matchAll(new RegExp(`${UPLOAD_URL_PREFIX_PATTERN}([A-Za-z0-9._-]+)`, "g"))) names.add(match[1]);
  return [...names];
}

const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

export function contentTypeFor(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return (dot >= 0 && CONTENT_TYPES[fileName.slice(dot).toLowerCase()]) || "application/octet-stream";
}

/** "uploads/abc.png" for either kind of address, or null if it is not one of ours. */
export function uploadKeyFromUrl(url: string): string | null {
  const match = new RegExp(`${UPLOADS_PATH}([A-Za-z0-9._-]+)$`).exec(url);
  return match ? `uploads/${match[1]}` : null;
}
