import { describe, expect, it } from "vitest";
import { detectImageFormat, IMAGE_EXTENSION_BY_FORMAT } from "../utils/image-signature";

describe("detectImageFormat", () => {
  it("recognizes a JPEG by its magic bytes", () => {
    const buffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
    expect(detectImageFormat(buffer)).toBe("jpeg");
  });

  it("recognizes a PNG by its magic bytes", () => {
    const buffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
    expect(detectImageFormat(buffer)).toBe("png");
  });

  it("recognizes GIF87a and GIF89a by their magic bytes", () => {
    expect(detectImageFormat(Buffer.from("GIF87a" + "\0\0\0\0", "latin1"))).toBe("gif");
    expect(detectImageFormat(Buffer.from("GIF89a" + "\0\0\0\0", "latin1"))).toBe("gif");
  });

  it("recognizes a WEBP (RIFF....WEBP) by its magic bytes", () => {
    const buffer = Buffer.concat([
      Buffer.from("RIFF", "latin1"),
      Buffer.from([0x00, 0x00, 0x00, 0x00]),
      Buffer.from("WEBP", "latin1"),
    ]);
    expect(detectImageFormat(buffer)).toBe("webp");
  });

  it("rejects a RIFF container that isn't WEBP (e.g. a .wav/.avi file)", () => {
    const buffer = Buffer.concat([
      Buffer.from("RIFF", "latin1"),
      Buffer.from([0x00, 0x00, 0x00, 0x00]),
      Buffer.from("AVI ", "latin1"),
    ]);
    expect(detectImageFormat(buffer)).toBeNull();
  });

  it("rejects an SVG even though its declared MIME type could be spoofed as an image — no sanitizer exists for it", () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    expect(detectImageFormat(svg)).toBeNull();
  });

  it("rejects a PDF renamed/declared as an image", () => {
    const pdf = Buffer.from("%PDF-1.4\n%\xe2\xe3\xcf\xd3", "latin1");
    expect(detectImageFormat(pdf)).toBeNull();
  });

  it("rejects an empty or too-short buffer without throwing", () => {
    expect(detectImageFormat(Buffer.alloc(0))).toBeNull();
    expect(detectImageFormat(Buffer.from([0xff]))).toBeNull();
  });

  it("maps every detected format to a safe, fixed extension", () => {
    expect(IMAGE_EXTENSION_BY_FORMAT.jpeg).toBe(".jpg");
    expect(IMAGE_EXTENSION_BY_FORMAT.png).toBe(".png");
    expect(IMAGE_EXTENSION_BY_FORMAT.gif).toBe(".gif");
    expect(IMAGE_EXTENSION_BY_FORMAT.webp).toBe(".webp");
  });
});
