import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import { sequelize, Agency, Package, Subscription } from "../models";
import { purgeAgencyData } from "../services/billing.service";

const TEST_RUN_ID = Date.now();

const agencyIds: string[] = [];
let plan: Package;

function bearer(token: string) {
  return { Authorization: `Bearer ${token}` };
}

async function registerOwner(suffix: string) {
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      acceptedTerms: true,
      agencyName: `Read Only ${suffix} ${TEST_RUN_ID}`,
      firstName: "Ana",
      lastName: "Yönetici",
      email: `read-only-${suffix}-${TEST_RUN_ID}@turventa.local`,
      password: "ownerpass123",
      packageId: plan.id,
    });
  expect(res.status).toBe(201);
  const id = res.body.data.agency.id as string;
  agencyIds.push(id);
  return { id, slug: res.body.data.agency.slug as string, token: res.body.data.token as string };
}

const DAY = 86_400_000;
const lapse = (id: string) => Subscription.update({ status: "expired", currentPeriodEnd: new Date(Date.now() - DAY) }, { where: { acentaId: id } });
const tourBody = () => ({ name: `Tur ${Math.random()}`, shortDescription: "t", description: "t", location: "X" });

beforeAll(async () => {
  plan = await Package.create({ name: `ReadOnly Plan ${TEST_RUN_ID}`, monthlyPrice: 444401, yearlyPrice: 1, features: { reporting: true }, isActive: true });
});

afterAll(async () => {
  for (const id of agencyIds) if (await Agency.findByPk(id)) await purgeAgencyData(id);
  await Package.destroy({ where: { id: plan.id } });
  await sequelize.close();
});

describe("dashboard is read-only once the subscription has run out", () => {
  it("lets a running account write", async () => {
    const owner = await registerOwner("running");
    const me = await request(app).get("/api/auth/me").set(bearer(owner.token));
    expect(me.body.data.readOnly).toBe(false);
    expect((await request(app).post("/api/campaigns").set(bearer(owner.token)).send({ name: "x" })).status).not.toBe(402);
  });

  it("allows reading but refuses every change", async () => {
    const owner = await registerOwner("expired");
    await lapse(owner.id);
    const h = bearer(owner.token);

    // reading still works
    for (const path of ["/api/tours", "/api/bookings", "/api/customers", "/api/campaigns", "/api/reports/summary?period=last30", "/api/billing"]) {
      expect((await request(app).get(path).set(h)).status, path).toBe(200);
    }
    const me = await request(app).get("/api/auth/me").set(h);
    expect(me.body.data.readOnly).toBe(true);

    // writing does not
    const writes = [
      request(app).post("/api/tours").set(h).send(tourBody()),
      request(app).patch("/api/agencies/me").set(h).send({ name: "Yeni Ad" }),
      request(app).post("/api/campaigns").set(h).send({ name: "x" }),
      request(app).post("/api/team").set(h).send({ firstName: "a", lastName: "b", email: "a@b.co", password: "memberpass123", permissions: [] }),
      request(app).post("/api/blog/posts").set(h).send({ title: "x", body: "y" }),
    ];
    for (const res of await Promise.all(writes)) {
      expect(res.status).toBe(402);
      expect(res.body.message).toContain("salt okunur");
    }
  });

  it("treats a passed end date as lapsed even before the expiry job has run", async () => {
    const owner = await registerOwner("by-date");
    await Subscription.update({ status: "active", currentPeriodEnd: new Date(Date.now() - 3600_000) }, { where: { acentaId: owner.id } });
    expect((await request(app).post("/api/tours").set(bearer(owner.token)).send(tourBody())).status).toBe(402);
  });

  it("keeps sign-in, password change and the plan page usable", async () => {
    const owner = await registerOwner("exempt");
    await lapse(owner.id);
    const h = bearer(owner.token);

    expect((await request(app).post("/api/auth/login").send({ email: `read-only-exempt-${TEST_RUN_ID}@turventa.local`, password: "ownerpass123" })).status).toBe(200);
    expect((await request(app).patch("/api/auth/me").set(h).send({ firstName: "Yeni", lastName: "Ad" })).status).toBe(200);
    const changed = await request(app).post("/api/auth/me/password").set(h).send({ currentPassword: "ownerpass123", newPassword: "ownerpass456" });
    expect(changed.status).toBe(200);
    // plan changes stay refused for a lapsed account, with the plan page's own message
    // (the password change signed the old session out and returned a fresh one)
    const change = await request(app).post("/api/billing/change-plan").set(bearer(changed.body.data.token)).send({ packageId: plan.id });
    expect(change.status).toBe(409);
  });

  it("opens up again the moment the subscription is renewed", async () => {
    const owner = await registerOwner("renewed");
    await lapse(owner.id);
    expect((await request(app).post("/api/tours").set(bearer(owner.token)).send(tourBody())).status).toBe(402);
    await Subscription.update({ status: "active", currentPeriodEnd: new Date(Date.now() + 30 * DAY) }, { where: { acentaId: owner.id } });
    expect((await request(app).post("/api/tours").set(bearer(owner.token)).send(tourBody())).status).not.toBe(402);
  });

  it("never restricts an agency that has no subscription record", async () => {
    const owner = await registerOwner("legacy");
    await Subscription.destroy({ where: { acentaId: owner.id } });
    expect((await request(app).get("/api/auth/me").set(bearer(owner.token))).body.data.readOnly).toBe(false);
    expect((await request(app).post("/api/tours").set(bearer(owner.token)).send(tourBody())).status).not.toBe(402);
  });
});

describe("public site of a lapsed agency", () => {
  it("is reported as unavailable (not as missing) and serves nothing", async () => {
    const owner = await registerOwner("public");
    const status = (slug: string) => request(app).get(`/api/agencies/site-status/${slug}`);

    const open = await status(owner.slug);
    expect(open.body.data.state).toBe("available");
    expect((await request(app).get(`/api/agencies/public/${owner.slug}`)).status).toBe(200);

    await lapse(owner.id);
    const closed = await status(owner.slug);
    expect(closed.body.data.state).toBe("unavailable");
    expect(closed.body.data.agency.name).toContain("Read Only public");
    expect((await request(app).get(`/api/agencies/public/${owner.slug}`)).status).toBe(404);
    expect((await request(app).get(`/api/public/agencies/${owner.slug}/campaigns`)).status).toBe(404);
    expect(
      (await request(app).post(`/api/public/agencies/${owner.slug}/auth/register`).send({ firstName: "a", lastName: "b", email: "a@b.co", password: "customerpass123" })).status
    ).toBeGreaterThanOrEqual(400);

    expect((await status("bu-acente-yok-123")).body.data.state).toBe("not_found");
  });
});
