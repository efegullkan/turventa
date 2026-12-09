import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { app } from "../app";
import { sequelize, Agency, Package } from "../models";
import { purgeAgencyData } from "../services/billing.service";
import { clearDomainSearchCache, normalizeDomainLabel, searchDomains } from "../services/domain-search.service";

const TEST_RUN_ID = Date.now();
const agencyIds: string[] = [];
let withDomain: Package;
let withoutDomain: Package;

/** A fake internet: the registries answer 200 for names in `registered`, 404 for the rest. */
function stubRegistries(registered: string[] = []) {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      calls.push(url);
      const domain = decodeURIComponent(url.split("/domain/")[1] ?? "");
      return new Response("{}", { status: registered.includes(domain) ? 200 : 404 });
    })
  );
  return calls;
}

beforeAll(async () => {
  withDomain = await Package.create({ name: `Domain Yes ${TEST_RUN_ID}`, monthlyPrice: 333301, yearlyPrice: 1, customDomainEnabled: true, features: { reporting: true }, isActive: true });
  withoutDomain = await Package.create({ name: `Domain No ${TEST_RUN_ID}`, monthlyPrice: 333302, yearlyPrice: 1, customDomainEnabled: false, features: { reporting: true }, isActive: true });
});

beforeEach(() => {
  clearDomainSearchCache();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

afterAll(async () => {
  for (const id of agencyIds) if (await Agency.findByPk(id)) await purgeAgencyData(id);
  await Package.destroy({ where: { id: [withDomain.id, withoutDomain.id] } });
  await sequelize.close();
});

async function owner(suffix: string, packageId: string, agencyName?: string) {
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      acceptedTerms: true,
      agencyName: agencyName ?? `Domain ${suffix} ${TEST_RUN_ID}`,
      firstName: "Ana",
      lastName: "Yönetici",
      email: `domain-${suffix}-${TEST_RUN_ID}@turventa.local`,
      password: "ownerpass123",
      packageId,
    });
  expect(res.status).toBe(201);
  agencyIds.push(res.body.data.agency.id);
  return { token: res.body.data.token as string };
}

describe("normalizeDomainLabel", () => {
  it("turns what people type into a domain label", () => {
    expect(normalizeDomainLabel("acenta1")).toBe("acenta1");
    expect(normalizeDomainLabel("Acenta1.com")).toBe("acenta1");
    expect(normalizeDomainLabel("  Çağlar Şehir Turizm ")).toBe("caglar-sehir-turizm");
    expect(normalizeDomainLabel("-x-y-")).toBe("x-y");
  });

  it("rejects what cannot be a domain", () => {
    expect(normalizeDomainLabel("")).toBeNull();
    expect(normalizeDomainLabel("a")).toBeNull();
    expect(normalizeDomainLabel("!!!")).toBeNull();
    expect(normalizeDomainLabel("a".repeat(64))).toBeNull();
  });
});

describe("registry lookup", () => {
  it("reports free and taken names per extension", async () => {
    stubRegistries(["acenta1.com", "acenta1.net"]);
    const { name, results } = await searchDomains("acenta1");
    expect(name).toBe("acenta1");
    expect(results).toEqual([
      { domain: "acenta1.com", tld: "com", status: "taken" },
      { domain: "acenta1.org", tld: "org", status: "available" },
      { domain: "acenta1.net", tld: "net", status: "taken" },
    ]);
  });

  it("marks only the failing extension as unknown", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request) => {
        if (String(input).includes("publicinterestregistry")) throw new Error("network down");
        return new Response("{}", { status: 404 });
      })
    );
    const { results } = await searchDomains("acenta2");
    expect(results.find((r) => r.tld === "org")?.status).toBe("unknown");
    expect(results.find((r) => r.tld === "com")?.status).toBe("available");
  });

  it("remembers a recent answer instead of asking again", async () => {
    const calls = stubRegistries();
    await searchDomains("acenta3");
    await searchDomains("acenta3");
    expect(calls).toHaveLength(3);
  });
});

describe("GET /api/domains/search", () => {
  it("searches the agency's own name when none is typed", async () => {
    stubRegistries(["istanbul-gezi-turizm.com"]);
    const { token } = await owner("own-name", withDomain.id, "İstanbul Gezi Turizm");
    const res = await request(app).get("/api/domains/search").set({ Authorization: `Bearer ${token}` });
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe("istanbul-gezi-turizm");
    expect(res.body.data.usedAgencyName).toBe(true);
    expect(res.body.data.results).toHaveLength(3);
    expect(res.body.data.results.find((r: { tld: string }) => r.tld === "com").status).toBe("taken");
  });

  it("searches what was typed and rejects nonsense", async () => {
    stubRegistries();
    const { token } = await owner("typed", withDomain.id);
    const h = { Authorization: `Bearer ${token}` };
    const ok = await request(app).get("/api/domains/search?name=Acenta7.com").set(h);
    expect(ok.body.data).toMatchObject({ name: "acenta7", usedAgencyName: false });
    expect((await request(app).get("/api/domains/search?name=!!").set(h)).status).toBe(422);
  });

  it("is a plan feature, and the main manager's alone", async () => {
    stubRegistries();
    const locked = await owner("locked", withoutDomain.id);
    const res = await request(app).get("/api/domains/search?name=acenta6").set({ Authorization: `Bearer ${locked.token}` });
    expect(res.status).toBe(403);
    expect(res.body.message).toContain("planınızda");

    const open = await owner("staff-owner", withDomain.id);
    const h = { Authorization: `Bearer ${open.token}` };
    const staff = await request(app)
      .post("/api/team")
      .set(h)
      .send({ firstName: "E", lastName: "K", email: `domain-staff-${TEST_RUN_ID}@turventa.local`, password: "memberpass123", permissions: ["tours.view"] });
    expect(staff.status).toBe(201);
    const login = await request(app).post("/api/auth/login").send({ email: `domain-staff-${TEST_RUN_ID}@turventa.local`, password: "memberpass123" });
    expect((await request(app).get("/api/domains/search?name=acenta6").set({ Authorization: `Bearer ${login.body.data.token}` })).status).toBe(403);

    expect((await request(app).get("/api/domains/search?name=acenta6")).status).toBe(401);
  });
});
