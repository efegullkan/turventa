import fs from "fs";
import os from "os";
import path from "path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { app } from "../app";
import { sequelize, Agency, Asset, Subscription, User } from "../models";
import { createLocalStorage, createR2Storage, removeStoredFile, setStorageForTests, type FileStorage } from "../services/file-storage";
import { contentTypeFor, referencedUploadNames, rewriteUploadOrigin, uploadKeyFromUrl } from "../utils/upload-urls";

const TEST_RUN_ID = Date.now();
const R2_BASE = "https://pub-abc123.r2.dev";
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]), Buffer.alloc(2048)]);

describe("upload addresses", () => {
  it("rewrites only the origin, in plain text and inside JSON, leaving other links alone", () => {
    const text = JSON.stringify({
      logo: "http://localhost:4000/uploads/aaa.png",
      gallery: ["https://old.example.com/uploads/bbb.jpg", "https://images.example.com/photo.jpg"],
      body: "![x](http://localhost:4000/uploads/ccc.webp) and https://turventa.com/blog",
    });
    const result = rewriteUploadOrigin(text, `${R2_BASE}/`);
    expect(result).toContain(`${R2_BASE}/uploads/aaa.png`);
    expect(result).toContain(`${R2_BASE}/uploads/bbb.jpg`);
    expect(result).toContain(`${R2_BASE}/uploads/ccc.webp`);
    expect(result).toContain("https://images.example.com/photo.jpg");
    expect(result).toContain("https://turventa.com/blog");
    expect(result).not.toContain("localhost");
    expect(rewriteUploadOrigin(result, R2_BASE)).toBe(result); // running it again changes nothing
  });

  it("finds the files a piece of text refers to, and the key of an address", () => {
    expect(referencedUploadNames(`a http://localhost:4000/uploads/x1.png b ${R2_BASE}/uploads/y2.jpg`).sort()).toEqual(["x1.png", "y2.jpg"]);
    expect(uploadKeyFromUrl("http://localhost:4000/uploads/x1.png")).toBe("uploads/x1.png");
    expect(uploadKeyFromUrl(`${R2_BASE}/uploads/y2.jpg`)).toBe("uploads/y2.jpg");
    expect(uploadKeyFromUrl("https://example.com/other/x.png")).toBeNull();
    expect(contentTypeFor("A.JPG")).toBe("image/jpeg");
    expect(contentTypeFor("a.png")).toBe("image/png");
    expect(contentTypeFor("a.bin")).toBe("application/octet-stream");
  });
});

describe("R2 driver", () => {
  const settings = { accountId: "acct", accessKeyId: "key", secretAccessKey: "secret", bucket: "turventa-dev", publicUrl: `${R2_BASE}/` };

  it("stores a file under uploads/ with its content type and a long cache lifetime, and returns the public address", async () => {
    const sent: unknown[] = [];
    const storage = createR2Storage(settings, { send: async (command) => void sent.push(command) });
    const url = await storage.put("abc.png", PNG, "image/png", "http://ignored");
    expect(url).toBe(`${R2_BASE}/uploads/abc.png`);
    const command = sent[0] as PutObjectCommand;
    expect(command).toBeInstanceOf(PutObjectCommand);
    expect(command.input).toMatchObject({ Bucket: "turventa-dev", Key: "uploads/abc.png", ContentType: "image/png" });
    expect(command.input.CacheControl).toContain("immutable");
  });

  it("deletes only files it owns, and survives a failing delete", async () => {
    const sent: unknown[] = [];
    let fail = false;
    const storage = createR2Storage(settings, {
      send: async (command) => {
        if (fail) throw new Error("network");
        sent.push(command);
      },
    });
    expect(storage.owns(`${R2_BASE}/uploads/abc.png`)).toBe(true);
    expect(storage.owns("http://localhost:4000/uploads/abc.png")).toBe(false);

    expect(await storage.remove(`${R2_BASE}/uploads/abc.png`)).toBe(true);
    expect((sent[0] as DeleteObjectCommand).input).toMatchObject({ Bucket: "turventa-dev", Key: "uploads/abc.png" });
    expect(await storage.remove("http://localhost:4000/uploads/abc.png")).toBe(false);
    expect(sent.length).toBe(1);

    fail = true;
    expect(await storage.remove(`${R2_BASE}/uploads/zzz.png`)).toBe(false);
  });
});

describe("local driver", () => {
  it("never mistakes a bucket address for a local file, even when a local file has the same name", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "turventa-local-"));
    fs.writeFileSync(path.join(dir, "same.png"), PNG);
    const local = createLocalStorage(dir, R2_BASE);
    expect(local.owns(`${R2_BASE}/uploads/same.png`)).toBe(false);
    expect(await local.remove(`${R2_BASE}/uploads/same.png`)).toBe(false);
    expect(fs.existsSync(path.join(dir, "same.png"))).toBe(true);
    expect(await local.remove("http://localhost:4000/uploads/same.png")).toBe(true);
    expect(fs.existsSync(path.join(dir, "same.png"))).toBe(false);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});

describe("uploads through a swapped-in driver", () => {
  const stored = new Map<string, Buffer>();
  const removed: string[] = [];
  const fake: FileStorage = {
    name: "r2",
    async put(fileName, body) {
      stored.set(fileName, body);
      return `${R2_BASE}/uploads/${fileName}`;
    },
    async remove(url) {
      removed.push(url);
      return true;
    },
    owns: (url) => url.startsWith(R2_BASE),
  };

  let agencyId: string;
  let token: string;

  beforeAll(async () => {
    setStorageForTests(fake);
    const res = await request(app)
      .post("/api/auth/register")
      .send({ acceptedTerms: true, agencyName: `File Storage ${TEST_RUN_ID}`, firstName: "A", lastName: "B", email: `file-storage-${TEST_RUN_ID}@turventa.local`, password: "testpass123" });
    agencyId = res.body.data.agency.id;
    token = res.body.data.token;
  });

  afterEach(() => {
    removed.length = 0;
  });

  afterAll(async () => {
    setStorageForTests(null);
    await Asset.destroy({ where: { acentaId: agencyId } });
    await Subscription.destroy({ where: { acentaId: agencyId } });
    await User.destroy({ where: { acentaId: agencyId } });
    await Agency.destroy({ where: { id: agencyId } });
    await sequelize.close();
  });

  it("sends new uploads to the driver, hands back its address and counts the size against the allowance", async () => {
    const res = await request(app).post("/api/uploads").set("Authorization", `Bearer ${token}`).attach("file", PNG, { filename: "foto.png", contentType: "image/png" });
    expect(res.status).toBe(201);
    expect(res.body.data.url).toMatch(new RegExp(`^${R2_BASE}/uploads/[0-9a-f-]+\\.png$`));
    const name = res.body.data.url.split("/").pop() as string;
    expect(stored.get(name)?.length).toBe(PNG.length);

    const asset = await Asset.findOne({ where: { acentaId: agencyId } });
    expect(asset!.url).toBe(res.body.data.url);
    expect(asset!.sizeBytes).toBe(PNG.length);
    // nothing was written to the local folder
    expect(fs.existsSync(path.join(__dirname, "../../public/uploads", name))).toBe(false);
  });

  it("deletes through the driver when the file is removed from the media library", async () => {
    const asset = await Asset.findOne({ where: { acentaId: agencyId } });
    const res = await request(app).delete(`/api/website/assets/${asset!.id}`).set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(removed).toContain(asset!.url);
  });

  it("falls back to the other place for addresses the active driver does not own", async () => {
    setStorageForTests(null); // the configured (local) driver is active again
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "turventa-fallback-"));
    // a bucket address while running locally is left alone: removing must not throw or touch disk
    await expect(removeStoredFile(`${R2_BASE}/uploads/nothing.png`)).resolves.toBeUndefined();
    fs.rmSync(dir, { recursive: true, force: true });
    setStorageForTests(fake);
  });
});
