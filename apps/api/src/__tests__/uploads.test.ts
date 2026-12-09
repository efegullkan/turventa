import fs from "fs";
import path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import { sequelize, Agency, User } from "../models";
import { UPLOADS_DIR } from "../middleware/upload";

const TEST_RUN_ID = Date.now();
const AGENCY_EMAIL = `upload-test-${TEST_RUN_ID}@turventa.local`;

let agency: { id: string };
let token: string;
const writtenFiles: string[] = [];

// Minimal-but-real magic-byte headers; detectImageFormat only inspects the
// first few bytes, so these don't need to be full, renderable images.
const REAL_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);

beforeAll(async () => {
  const res = await request(app).post("/api/auth/register").send({
    acceptedTerms: true,
    agencyName: `Upload Test Agency ${TEST_RUN_ID}`,
    firstName: "Test",
    lastName: "User",
    email: AGENCY_EMAIL,
    password: "testpass123",
  });
  agency = { id: res.body.data.agency.id };
  token = res.body.data.token;
});

afterAll(async () => {
  await User.destroy({ where: { acentaId: agency.id } });
  await Agency.destroy({ where: { id: agency.id } });

  for (const filePath of writtenFiles) {
    await fs.promises.rm(filePath, { force: true });
  }

  await sequelize.close();
});

function urlToDiskPath(url: string): string {
  const filename = url.split("/uploads/")[1];
  return path.join(UPLOADS_DIR, filename);
}

describe("POST /api/uploads", () => {
  it("requires authentication", async () => {
    const res = await request(app)
      .post("/api/uploads")
      .attach("file", REAL_PNG, { filename: "photo.png", contentType: "image/png" });
    expect(res.status).toBe(401);
  });

  it("accepts a genuine PNG and names it by its verified format, not the uploaded filename", async () => {
    const res = await request(app)
      .post("/api/uploads")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", REAL_PNG, { filename: "photo.png", contentType: "image/png" });

    if (res.body?.data?.url) writtenFiles.push(urlToDiskPath(res.body.data.url));

    expect(res.status).toBe(201);
    expect(res.body.data.url).toMatch(/\/uploads\/[0-9a-f-]+\.png$/);
    expect(fs.existsSync(urlToDiskPath(res.body.data.url))).toBe(true);
  });

  it("rejects a file whose content is not a real image, even with a spoofed image MIME type and filename", async () => {
    const maliciousPayload = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(document.cookie)</script></svg>'
    );

    const res = await request(app)
      .post("/api/uploads")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", maliciousPayload, { filename: "totally-a-photo.png", contentType: "image/png" });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
  });

  it("derives the stored extension from the real content, ignoring a mismatched declared MIME type", async () => {
    // Real PNG bytes, but the client claims it's a JPEG — the signature
    // (not the attacker-controlled declared type or filename) must win.
    const res = await request(app)
      .post("/api/uploads")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", REAL_PNG, { filename: "photo.jpg", contentType: "image/jpeg" });

    if (res.body?.data?.url) writtenFiles.push(urlToDiskPath(res.body.data.url));

    expect(res.status).toBe(201);
    expect(res.body.data.url).toMatch(/\.png$/);

    const diskPath = urlToDiskPath(res.body.data.url);
    const written = await fs.promises.readFile(diskPath);
    // Content on disk is still the real PNG bytes we sent — only the
    // extension/mimetype bookkeeping was derived from the signature.
    expect(written.subarray(0, 4)).toEqual(REAL_PNG.subarray(0, 4));
  });

  it("rejects an SVG outright — it is never in the accepted MIME allowlist", async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    const res = await request(app)
      .post("/api/uploads")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", svg, { filename: "icon.svg", contentType: "image/svg+xml" });

    expect(res.status).toBe(422);
  });

  it("rejects a file larger than the configured size limit", async () => {
    const oversized = Buffer.concat([REAL_PNG, Buffer.alloc(9 * 1024 * 1024)]);
    const res = await request(app)
      .post("/api/uploads")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", oversized, { filename: "huge.png", contentType: "image/png" });

    expect(res.status).toBe(422);
  });
});
