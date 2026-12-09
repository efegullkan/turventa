import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import { sequelize, Agency, Asset, AuditLog, Package, Subscription, SuperAdmin, User } from "../models";
import { UPLOADS_DIR } from "../middleware/upload";

const TEST_RUN_ID = Date.now();
const KB = 1024;
const PNG_HEADER = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
/** A file the upload check accepts, padded to roughly `kb` kilobytes. */
const png = (kb: number) => Buffer.concat([PNG_HEADER, Buffer.alloc(kb * KB)]);

const createdAgencyIds: string[] = [];
const createdPackageIds: string[] = [];
let adminId: string;
let adminToken: string;

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const diskPath = (url: string) => path.join(UPLOADS_DIR, url.split("/uploads/")[1]);

async function register(suffix: string, packageId?: string) {
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      acceptedTerms: true,
      agencyName: `Storage Test ${suffix} ${TEST_RUN_ID}`,
      firstName: "Test",
      lastName: "User",
      email: `storage-${suffix}-${TEST_RUN_ID}@turventa.local`,
      password: "testpass123",
      packageId,
    });
  const id = res.body.data.agency.id as string;
  createdAgencyIds.push(id);
  return { id, token: res.body.data.token as string };
}

const upload = (token: string, kb: number) => request(app).post("/api/uploads").set(bearer(token)).attach("file", png(kb), { filename: "foto.png", contentType: "image/png" });
const setQuota = (agencyId: string, quotaMb: number | null) => request(app).patch(`/api/admin/agencies/${agencyId}/storage-quota`).set(bearer(adminToken)).send({ quotaMb });
const usage = async (token: string) => (await request(app).get("/api/uploads/usage").set(bearer(token))).body.data;

beforeAll(async () => {
  const admin = await SuperAdmin.create({
    name: `Storage Admin ${TEST_RUN_ID}`,
    email: `storage-admin-${TEST_RUN_ID}@turventa.local`,
    passwordHash: await bcrypt.hash("adminpass123", 10),
  });
  adminId = admin.id;
  const login = await request(app).post("/api/admin/auth/login").send({ email: admin.email, password: "adminpass123" });
  adminToken = login.body.data.token;
});

afterAll(async () => {
  for (const acentaId of createdAgencyIds) {
    const assets = await Asset.findAll({ where: { acentaId } });
    for (const asset of assets) await fs.promises.rm(diskPath(asset.url), { force: true });
    await Asset.destroy({ where: { acentaId } });
    await User.destroy({ where: { acentaId } });
    await Subscription.destroy({ where: { acentaId } });
    await Agency.destroy({ where: { id: acentaId } });
  }
  await Package.destroy({ where: { id: createdPackageIds } });
  await AuditLog.destroy({ where: { adminId } });
  await SuperAdmin.destroy({ where: { id: adminId } });
  await sequelize.close();
});

describe("an agency's storage allowance", () => {
  it("starts from the plan's allowance and shows it, with nothing used", async () => {
    const agency = await register("plan");
    const status = await usage(agency.token);
    expect(status).toMatchObject({ usedBytes: 0, limitBytes: 500 * 1024 * 1024, source: "plan", overrideMb: null });
    const billing = await request(app).get("/api/billing").set(bearer(agency.token));
    expect(billing.body.data.storage.limitBytes).toBe(500 * 1024 * 1024);
    expect(billing.body.data.usage.storageBytes).toBe(0);
  });

  it("counts every upload and refuses the one that would not fit, telling the agency to contact Turventa", async () => {
    const agency = await register("full");
    expect((await setQuota(agency.id, 1)).status).toBe(200);

    const first = await upload(agency.token, 600);
    expect(first.status).toBe(201);
    expect((await usage(agency.token)).usedBytes).toBeGreaterThan(600 * KB);

    const second = await upload(agency.token, 600);
    expect(second.status).toBe(413);
    expect(second.body.message).toContain("Depolama alanınız doldu");
    expect(second.body.message).toContain("Turventa ile iletişime");

    // the refused file left nothing behind
    expect((await usage(agency.token)).usedBytes).toBeLessThan(700 * KB);
    expect(await Asset.count({ where: { acentaId: agency.id } })).toBe(1);

    // a smaller file that does fit is still welcome
    expect((await upload(agency.token, 100)).status).toBe(201);
  });

  it("frees the space when a file is deleted from the media library, and removes it from disk", async () => {
    const agency = await register("delete");
    await setQuota(agency.id, 1);
    const stored = await upload(agency.token, 700);
    expect(stored.status).toBe(201);
    expect((await upload(agency.token, 700)).status).toBe(413);

    const asset = await Asset.findOne({ where: { acentaId: agency.id } });
    expect(fs.existsSync(diskPath(asset!.url))).toBe(true);
    const removed = await request(app).delete(`/api/website/assets/${asset!.id}`).set(bearer(agency.token));
    expect(removed.status).toBe(200);
    expect(fs.existsSync(diskPath(asset!.url))).toBe(false);
    expect((await usage(agency.token)).usedBytes).toBe(0);
    expect((await upload(agency.token, 700)).status).toBe(201);
  });

  it("lets the platform team override the plan for one agency and hand control back", async () => {
    const agency = await register("override");
    const other = await register("override-other");

    await setQuota(agency.id, 0);
    expect((await upload(agency.token, 10)).status).toBe(413);
    expect(await usage(agency.token)).toMatchObject({ limitBytes: 0, source: "agency", overrideMb: 0 });
    // another agency is untouched
    expect((await upload(other.token, 10)).status).toBe(201);

    await setQuota(agency.id, 50);
    expect((await upload(agency.token, 10)).status).toBe(201);

    const cleared = await setQuota(agency.id, null);
    expect(cleared.body.data).toMatchObject({ source: "plan", overrideMb: null, limitBytes: 500 * 1024 * 1024 });

    const detail = await request(app).get(`/api/admin/agencies/${agency.id}`).set(bearer(adminToken));
    expect(detail.body.data.storage.source).toBe("plan");
    expect(detail.body.data.usage.storageBytes).toBeGreaterThan(0);
  });

  it("validates the override, restricts it to platform admins and records it in the audit log", async () => {
    const agency = await register("admin-only");
    expect((await setQuota(agency.id, -5)).status).toBe(422);
    expect((await setQuota(agency.id, 1.5)).status).toBe(422);
    const owner = await request(app).patch(`/api/admin/agencies/${agency.id}/storage-quota`).set(bearer(agency.token)).send({ quotaMb: 99999 });
    expect(owner.status).toBe(403);
    expect((await request(app).patch(`/api/admin/agencies/${agency.id}/storage-quota`).send({ quotaMb: 1 })).status).toBe(401);

    await setQuota(agency.id, 200);
    const logs = await AuditLog.findAll({ where: { adminId, action: "agency.set_storage_quota", targetId: agency.id } });
    expect(logs.length).toBe(1);
  });

  it("holds the line when uploads arrive at the same moment", async () => {
    const agency = await register("parallel");
    await setQuota(agency.id, 1);
    const results = await Promise.all([0, 1, 2, 3, 4, 5].map(() => upload(agency.token, 400)));
    const accepted = results.filter((res) => res.status === 201).length;
    expect(accepted).toBe(2);
    expect(results.filter((res) => res.status === 413).length).toBe(4);
    expect((await usage(agency.token)).usedBytes).toBeLessThanOrEqual(1024 * 1024);
  });

  it("follows a plan's allowance, including unlimited", async () => {
    const small = await Package.create({ name: `Storage Small ${TEST_RUN_ID}`, monthlyPrice: 777801, yearlyPrice: 1, maxStorageMb: 1, isActive: true });
    const unlimited = await Package.create({ name: `Storage Unlimited ${TEST_RUN_ID}`, monthlyPrice: 777802, yearlyPrice: 1, maxStorageMb: null, isActive: true });
    createdPackageIds.push(small.id, unlimited.id);

    const limited = await register("small", small.id);
    expect((await usage(limited.token)).limitBytes).toBe(1024 * 1024);
    expect((await upload(limited.token, 900)).status).toBe(201);
    expect((await upload(limited.token, 900)).status).toBe(413);

    const open = await register("unlimited", unlimited.id);
    expect(await usage(open.token)).toMatchObject({ limitBytes: null, source: "plan" });
    expect((await upload(open.token, 2000)).status).toBe(201);
  });

  it("refuses a downgrade to a plan whose allowance the stored files exceed", async () => {
    const small = await Package.create({ name: `Storage Down Small ${TEST_RUN_ID}`, monthlyPrice: 777811, yearlyPrice: 1, maxStorageMb: 1, isActive: true });
    const big = await Package.create({ name: `Storage Down Big ${TEST_RUN_ID}`, monthlyPrice: 777812, yearlyPrice: 1, maxStorageMb: 50, isActive: true });
    createdPackageIds.push(small.id, big.id);

    const agency = await register("downgrade", big.id);
    expect((await upload(agency.token, 1500)).status).toBe(201);
    const change = await request(app).post("/api/billing/change-plan").set(bearer(agency.token)).send({ packageId: small.id });
    expect(change.status).toBe(409);
    expect(change.body.message).toContain("Medya Kütüphanesi");
  });

  it("removes an agency's files from disk when the agency is deleted", async () => {
    const agency = await register("purge");
    await upload(agency.token, 50);
    const asset = await Asset.findOne({ where: { acentaId: agency.id } });
    const file = diskPath(asset!.url);
    expect(fs.existsSync(file)).toBe(true);

    const name = `Storage Test purge ${TEST_RUN_ID}`;
    const removed = await request(app).delete(`/api/admin/agencies/${agency.id}`).set(bearer(adminToken)).send({ confirmName: name });
    expect(removed.status).toBe(200);
    expect(fs.existsSync(file)).toBe(false);
  });

  it("does not hold a platform admin's own uploads to any agency allowance", async () => {
    const res = await request(app).post("/api/uploads").set(bearer(adminToken)).attach("file", png(20), { filename: "kapak.png", contentType: "image/png" });
    expect(res.status).toBe(201);
    await fs.promises.rm(diskPath(res.body.data.url), { force: true });
  });
});
