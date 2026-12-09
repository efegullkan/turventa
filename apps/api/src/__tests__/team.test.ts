import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import { sequelize, Agency, Package, Subscription, User } from "../models";

const TEST_RUN_ID = Date.now();

const createdAgencyIds: string[] = [];
const createdPackageIds: string[] = [];

let limitedPackage: Package; // maxUsers = 2
let unlimitedPackage: Package;

interface Owner {
  token: string;
  agencyId: string;
  email: string;
}

async function registerOwner(suffix: string, packageId: string): Promise<Owner> {
  const email = `team-${suffix}-${TEST_RUN_ID}@turventa.local`;
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      acceptedTerms: true,
      agencyName: `Team Test ${suffix} ${TEST_RUN_ID}`,
      firstName: "Ana",
      lastName: "Yönetici",
      email,
      password: "ownerpass123",
      packageId,
    });
  expect(res.status).toBe(201);
  const agencyId = res.body.data.agency.id as string;
  createdAgencyIds.push(agencyId);
  return { token: res.body.data.token as string, agencyId, email };
}

function auth(token: string) {
  return { Authorization: `Bearer ${token}` };
}

async function addMember(owner: Owner, suffix: string, permissions: string[], password = "memberpass123") {
  const email = `team-member-${suffix}-${TEST_RUN_ID}@turventa.local`;
  const res = await request(app)
    .post("/api/team")
    .set(auth(owner.token))
    .send({ firstName: "Ekip", lastName: suffix, email, password, permissions });
  return { res, email, password };
}

async function loginAs(email: string, password: string) {
  return request(app).post("/api/auth/login").send({ email, password });
}

beforeAll(async () => {
  limitedPackage = await Package.create({
    name: `Team Limited ${TEST_RUN_ID}`,
    monthlyPrice: 888888,
    yearlyPrice: 8888880,
    maxTours: null,
    maxUsers: 2,
    isActive: true,
  });
  unlimitedPackage = await Package.create({
    name: `Team Unlimited ${TEST_RUN_ID}`,
    monthlyPrice: 888889,
    yearlyPrice: 8888890,
    maxTours: null,
    maxUsers: null,
    isActive: true,
  });
  createdPackageIds.push(limitedPackage.id, unlimitedPackage.id);
});

afterAll(async () => {
  for (const acentaId of createdAgencyIds) {
    await User.destroy({ where: { acentaId } });
    await Subscription.destroy({ where: { acentaId } });
    await Agency.destroy({ where: { id: acentaId } });
  }
  await Package.destroy({ where: { id: createdPackageIds } });
  await sequelize.close();
});

describe("staff permissions", () => {
  it("lets a staff user use only what was granted, at the level granted", async () => {
    const owner = await registerOwner("perm", unlimitedPackage.id);
    const { res, email, password } = await addMember(owner, "viewer", ["tours.view", "bookings.manage"]);
    expect(res.status).toBe(201);
    // manage implies view, and the stored list is normalised
    expect(res.body.data.permissions).toEqual(["bookings.view", "bookings.manage", "tours.view"]);
    expect(res.body.data.role).toBe("member");

    const login = await loginAs(email, password);
    expect(login.status).toBe(200);
    const token = login.body.data.token as string;
    expect(login.body.data.user.permissions).toContain("bookings.manage");

    // granted: view tours, view/manage bookings
    expect((await request(app).get("/api/tours").set(auth(token))).status).toBe(200);
    expect((await request(app).get("/api/bookings").set(auth(token))).status).toBe(200);

    // view-only on tours: any write is refused
    const createTour = await request(app).post("/api/tours").set(auth(token)).send({ name: "x" });
    expect(createTour.status).toBe(403);

    // never granted
    expect((await request(app).get("/api/reports/summary").set(auth(token))).status).toBe(403);
    expect((await request(app).get("/api/campaigns").set(auth(token))).status).toBe(403);
    expect((await request(app).get("/api/customer-tasks").set(auth(token))).status).toBe(403);
    expect((await request(app).get("/api/website/overview").set(auth(token))).status).toBe(403);
    expect((await request(app).get("/api/blog/posts").set(auth(token))).status).toBe(403);
    expect((await request(app).patch("/api/agencies/me").set(auth(token)).send({ name: "Hack" })).status).toBe(403);

    // team management and onboarding are never delegable
    expect((await request(app).get("/api/team").set(auth(token))).status).toBe(403);
    expect((await request(app).post("/api/team").set(auth(token)).send({})).status).toBe(403);
    expect((await request(app).get("/api/onboarding/status").set(auth(token))).status).toBe(403);
  });

  it("lets booking staff read the tours and customers they need without managing them", async () => {
    const owner = await registerOwner("readable", unlimitedPackage.id);
    const { email, password } = await addMember(owner, "bk", ["bookings.manage"]);
    const token = (await loginAs(email, password)).body.data.token as string;

    expect((await request(app).get("/api/tours").set(auth(token))).status).toBe(200);
    expect((await request(app).get("/api/customers").set(auth(token))).status).toBe(200);
    expect((await request(app).post("/api/tours").set(auth(token)).send({})).status).toBe(403);
    expect((await request(app).post("/api/customers").set(auth(token)).send({})).status).toBe(403);
  });

  it("applies permission changes to an already-issued token immediately", async () => {
    const owner = await registerOwner("revoke", unlimitedPackage.id);
    const { res, email, password } = await addMember(owner, "rv", ["reports.view"]);
    const memberId = res.body.data.id as string;
    const token = (await loginAs(email, password)).body.data.token as string;

    expect((await request(app).get("/api/reports/summary").set(auth(token))).status).not.toBe(403);

    const revoke = await request(app).patch(`/api/team/${memberId}`).set(auth(owner.token)).send({ permissions: [] });
    expect(revoke.status).toBe(200);

    expect((await request(app).get("/api/reports/summary").set(auth(token))).status).toBe(403);
  });

  it("ignores unknown permission keys", async () => {
    const owner = await registerOwner("unknown", unlimitedPackage.id);
    const { res } = await addMember(owner, "uk", ["team.manage", "admin", "tours.delete", "tours.view"]);
    expect(res.status).toBe(201);
    expect(res.body.data.permissions).toEqual(["tours.view"]);
  });

  it("gives the main manager every permission", async () => {
    const owner = await registerOwner("owner", unlimitedPackage.id);
    const me = await request(app).get("/api/auth/me").set(auth(owner.token));
    expect(me.body.data.user.role).toBe("admin");
    expect(me.body.data.user.permissions).toContain("settings.manage");
    expect((await request(app).get("/api/reports/summary").set(auth(owner.token))).status).not.toBe(403);
    expect((await request(app).get("/api/team").set(auth(owner.token))).status).toBe(200);
  });
});

describe("plan user limit", () => {
  it("blocks adding users beyond the plan and frees a slot when someone is deactivated", async () => {
    const owner = await registerOwner("limit", limitedPackage.id); // owner counts as 1 of 2

    const first = await addMember(owner, "l1", ["tours.view"]);
    expect(first.res.status).toBe(201);

    const second = await addMember(owner, "l2", ["tours.view"]);
    expect(second.res.status).toBe(403);
    expect(second.res.body.error?.message ?? second.res.body.message).toMatch(/limit/i);

    const overview = await request(app).get("/api/team").set(auth(owner.token));
    expect(overview.body.data.limit).toBe(2);
    expect(overview.body.data.activeCount).toBe(2);
    expect(overview.body.data.members).toHaveLength(2);

    const deactivate = await request(app)
      .patch(`/api/team/${first.res.body.data.id}`)
      .set(auth(owner.token))
      .send({ isActive: false });
    expect(deactivate.status).toBe(200);
    expect(deactivate.body.data.isActive).toBe(false);

    const third = await addMember(owner, "l3", ["tours.view"]);
    expect(third.res.status).toBe(201);

    // the freed slot is taken, so the first user cannot be switched back on
    const reactivate = await request(app)
      .patch(`/api/team/${first.res.body.data.id}`)
      .set(auth(owner.token))
      .send({ isActive: true });
    expect(reactivate.status).toBe(403);
  });
});

describe("deactivation and removal", () => {
  it("locks a deactivated user out immediately, including an existing session", async () => {
    const owner = await registerOwner("deact", unlimitedPackage.id);
    const { res, email, password } = await addMember(owner, "dc", ["tours.view"]);
    const memberId = res.body.data.id as string;
    const token = (await loginAs(email, password)).body.data.token as string;
    expect((await request(app).get("/api/tours").set(auth(token))).status).toBe(200);

    await request(app).patch(`/api/team/${memberId}`).set(auth(owner.token)).send({ isActive: false });

    expect((await request(app).get("/api/tours").set(auth(token))).status).toBe(403);
    expect((await loginAs(email, password)).status).toBe(403);

    await request(app).patch(`/api/team/${memberId}`).set(auth(owner.token)).send({ isActive: true });
    expect((await request(app).get("/api/tours").set(auth(token))).status).toBe(200);
  });

  it("revokes the session of a removed user", async () => {
    const owner = await registerOwner("remove", unlimitedPackage.id);
    const { res, email, password } = await addMember(owner, "rm", ["tours.view"]);
    const token = (await loginAs(email, password)).body.data.token as string;

    const del = await request(app).delete(`/api/team/${res.body.data.id}`).set(auth(owner.token));
    expect(del.status).toBe(200);

    expect((await request(app).get("/api/tours").set(auth(token))).status).toBe(401);
    expect((await loginAs(email, password)).status).toBe(401);
  });

  it("protects the main manager account", async () => {
    const owner = await registerOwner("protect", unlimitedPackage.id);
    const overview = await request(app).get("/api/team").set(auth(owner.token));
    const ownerId = overview.body.data.members[0].id as string;
    expect(overview.body.data.members[0].role).toBe("admin");

    expect(
      (await request(app).patch(`/api/team/${ownerId}`).set(auth(owner.token)).send({ isActive: false })).status
    ).toBe(409);
    expect((await request(app).delete(`/api/team/${ownerId}`).set(auth(owner.token))).status).toBe(409);
    expect(
      (await request(app).post(`/api/team/${ownerId}/password`).set(auth(owner.token)).send({ password: "newpass1234" }))
        .status
    ).toBe(409);
  });
});

describe("tenant isolation and credentials", () => {
  it("never lets one agency touch another agency's users", async () => {
    const ownerA = await registerOwner("iso-a", unlimitedPackage.id);
    const ownerB = await registerOwner("iso-b", unlimitedPackage.id);
    const { res } = await addMember(ownerA, "ia", ["tours.view"]);
    const memberId = res.body.data.id as string;

    expect((await request(app).patch(`/api/team/${memberId}`).set(auth(ownerB.token)).send({ isActive: false })).status).toBe(404);
    expect((await request(app).delete(`/api/team/${memberId}`).set(auth(ownerB.token))).status).toBe(404);

    const listB = await request(app).get("/api/team").set(auth(ownerB.token));
    expect(listB.body.data.members.map((member: { id: string }) => member.id)).not.toContain(memberId);
  });

  it("rejects duplicate emails (case-insensitive) and weak passwords", async () => {
    const owner = await registerOwner("cred", unlimitedPackage.id);
    const first = await addMember(owner, "cr", ["tours.view"]);
    expect(first.res.status).toBe(201);

    const dup = await request(app)
      .post("/api/team")
      .set(auth(owner.token))
      .send({ firstName: "A", lastName: "B", email: first.email.toUpperCase(), password: "longenough1", permissions: [] });
    expect(dup.status).toBe(409);

    const weak = await request(app)
      .post("/api/team")
      .set(auth(owner.token))
      .send({ firstName: "A", lastName: "B", email: `weak-${TEST_RUN_ID}@turventa.local`, password: "short", permissions: [] });
    expect(weak.status).toBe(422);
  });

  it("lets the manager reset a password and lets a user change their own", async () => {
    const owner = await registerOwner("pw", unlimitedPackage.id);
    const { res, email, password } = await addMember(owner, "pw", ["tours.view"]);
    const memberId = res.body.data.id as string;

    const reset = await request(app)
      .post(`/api/team/${memberId}/password`)
      .set(auth(owner.token))
      .send({ password: "brandnewpass1" });
    expect(reset.status).toBe(200);
    expect((await loginAs(email, password)).status).toBe(401);
    const login = await loginAs(email, "brandnewpass1");
    expect(login.status).toBe(200);
    const token = login.body.data.token as string;

    const wrongCurrent = await request(app)
      .post("/api/auth/me/password")
      .set(auth(token))
      .send({ currentPassword: "nope", newPassword: "anotherpass12" });
    expect(wrongCurrent.status).toBe(422);

    const change = await request(app)
      .post("/api/auth/me/password")
      .set(auth(token))
      .send({ currentPassword: "brandnewpass1", newPassword: "anotherpass12" });
    expect(change.status).toBe(200);
    expect((await loginAs(email, "anotherpass12")).status).toBe(200);
  });
});
