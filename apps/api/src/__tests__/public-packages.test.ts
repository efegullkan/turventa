import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import { Package } from "../models";

const TEST_RUN_ID = Date.now();
const createdPackageIds: string[] = [];

let cheapActive: Package;
let expensiveActive: Package;
let inactive: Package;

beforeAll(async () => {
  cheapActive = await Package.create({
    name: `Public Test Cheap ${TEST_RUN_ID}`,
    description: "cheap active package",
    monthlyPrice: 111,
    yearlyPrice: 1110,
    currency: "TRY",
    maxTours: 5,
    maxUsers: 1,
    customDomainEnabled: false,
    features: { reporting: true },
    isActive: true,
  });
  expensiveActive = await Package.create({
    name: `Public Test Expensive ${TEST_RUN_ID}`,
    description: "expensive active package",
    monthlyPrice: 999,
    yearlyPrice: 9990,
    currency: "TRY",
    maxTours: null,
    maxUsers: null,
    customDomainEnabled: true,
    features: { reporting: true },
    isActive: true,
  });
  inactive = await Package.create({
    name: `Public Test Inactive ${TEST_RUN_ID}`,
    description: "retired package",
    monthlyPrice: 1,
    yearlyPrice: 1,
    currency: "TRY",
    maxTours: 1,
    maxUsers: 1,
    customDomainEnabled: false,
    features: { reporting: true },
    isActive: false,
  });
  createdPackageIds.push(cheapActive.id, expensiveActive.id, inactive.id);
});

afterAll(async () => {
  await Package.destroy({ where: { id: createdPackageIds } });
});

describe("GET /api/public/packages", () => {
  it("returns only active packages, cheapest first, without auth", async () => {
    const res = await request(app).get("/api/public/packages");

    expect(res.status).toBe(200);
    const ids = (res.body.data as Array<{ id: string }>).map((pkg) => pkg.id);
    expect(ids).not.toContain(inactive.id);

    const cheapIndex = ids.indexOf(cheapActive.id);
    const expensiveIndex = ids.indexOf(expensiveActive.id);
    expect(cheapIndex).toBeGreaterThanOrEqual(0);
    expect(expensiveIndex).toBeGreaterThan(cheapIndex);
  });
});
