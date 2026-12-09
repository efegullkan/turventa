/**
 * Validates image content by magic-byte signature instead of trusting the
 * client-declared MIME type or the uploaded filename's extension — both are
 * fully attacker-controlled. Only these four raster formats are recognized;
 * everything else (including SVG, which can carry embedded script) is
 * rejected outright rather than sniffed, since this project has no SVG
 * sanitization pipeline to render it safely.
 */

export type DetectedImageFormat = "jpeg" | "png" | "gif" | "webp";

export const IMAGE_EXTENSION_BY_FORMAT: Record<DetectedImageFormat, string> = {
  jpeg: ".jpg",
  png: ".png",
  gif: ".gif",
  webp: ".webp",
};

function matchesBytes(buffer: Buffer, offset: number, expected: number[]): boolean {
  if (buffer.length < offset + expected.length) return false;
  for (let i = 0; i < expected.length; i += 1) {
    if (buffer[offset + i] !== expected[i]) return false;
  }
  return true;
}

export function detectImageFormat(buffer: Buffer): DetectedImageFormat | null {
  if (matchesBytes(buffer, 0, [0xff, 0xd8, 0xff])) {
    return "jpeg";
  }
  if (matchesBytes(buffer, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return "png";
  }
  if (matchesBytes(buffer, 0, [0x47, 0x49, 0x46, 0x38]) && matchesBytes(buffer, 4, [0x37, 0x61])) {
    return "gif"; // GIF87a
  }
  if (matchesBytes(buffer, 0, [0x47, 0x49, 0x46, 0x38]) && matchesBytes(buffer, 4, [0x39, 0x61])) {
    return "gif"; // GIF89a
  }
  if (matchesBytes(buffer, 0, [0x52, 0x49, 0x46, 0x46]) && matchesBytes(buffer, 8, [0x57, 0x45, 0x42, 0x50])) {
    return "webp"; // "RIFF"....."WEBP"
  }
  return null;
}
