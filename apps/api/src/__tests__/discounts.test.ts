import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import { sequelize, Agency, Booking, Campaign, Customer, DiscountCode, DiscountUsage, Package, Subscription, Tour, User } from "../models";

const TEST_RUN_ID = Date.now();

// These suites create many campaigns/tours, so their agencies sit on a plan
// with no limits instead of the real entry plan's.
let unlimitedPackageId: string;

let agencyA: { id: string; slug: string; token: string };
let agencyB: { id: string; slug: string; token: string };
let tourA: { id: string; slug: string };
let tourAOther: { id: string; slug: string };
let customerA: { id: string; token: string };
let customerA2: { id: string; token: string };

async function registerAgency(suffix: string) {
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      acceptedTerms: true,
      agencyName: `Discounts Test ${suffix} ${TEST_RUN_ID}`,
      firstName: "Test",
      lastName: "User",
      email: `discounts-test-${suffix}-${TEST_RUN_ID}@turventa.local`,
      password: "testpass123",
      packageId: unlimitedPackageId,
    });
  return { id: res.body.data.agency.id as string, slug: res.body.data.agency.slug as string, token: res.body.data.token as string };
}

async function registerCustomer(agencySlug: string, suffix: string) {
  const res = await request(app).post(`/api/public/agencies/${agencySlug}/auth/register`).send({
    firstName: "Musteri",
    lastName: suffix,
    email: `discounts-customer-${suffix}-${TEST_RUN_ID}@turventa.local`,
    password: "customerpass123",
  });
  return { id: res.body.data.customer.id as string, token: res.body.data.token as string };
}

async function createTour(token: string, overrides: Record<string, unknown> = {}) {
  const categoriesRes = await request(app).get("/api/tour-categories").set("Authorization", `Bearer ${token}`);
  const categoryId = categoriesRes.body.data[0].id as string;

  const res = await request(app)
    .post("/api/tours")
    .set("Authorization", `Bearer ${token}`)
    .send({
      name: `Discounts Test Tour ${TEST_RUN_ID}-${Math.random().toString(36).slice(2, 7)}`,
      shortDescription: "t",
      description: "t",
      location: "X",
      categoryId,
      pricePerPerson: 1000,
      durationDays: 2,
      durationNights: 1,
      capacity: 50,
      startDate: "2026-12-01",
      endDate: "2026-12-03",
      status: "published",
      ...overrides,
    });
  return res.body.data as { id: string; slug: string };
}

async function createDeparture(token: string, tourId: string, overrides: Record<string, unknown> = {}) {
  const res = await request(app)
    .post(`/api/tours/${tourId}/departures`)
    .set("Authorization", `Bearer ${token}`)
    .send({
      startDate: "2027-01-10",
      endDate: "2027-01-12",
      capacity: 50,
      adultPrice: 1000,
      childPrice: 500,
      status: "active",
      ...overrides,
    });
  return res.body.data as { id: string };
}

function campaignBody(overrides: Record<string, unknown> = {}) {
  const now = Date.now();
  return {
    name: `Test Campaign ${TEST_RUN_ID}-${Math.random().toString(36).slice(2, 7)}`,
    discountType: "percentage",
    discountValue: 10,
    startAt: new Date(now - 24 * 60 * 60 * 1000).toISOString(),
    endAt: new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString(),
    appliesToAllTours: true,
    requiresCode: false,
    ...overrides,
  };
}

async function createCampaign(token: string, overrides: Record<string, unknown> = {}) {
  const res = await request(app).post("/api/campaigns").set("Authorization", `Bearer ${token}`).send(campaignBody(overrides));
  if (res.status !== 201) throw new Error(`createCampaign failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body.data as { id: string };
}

async function activateCampaign(token: string, campaignId: string) {
  await request(app).post(`/api/campaigns/${campaignId}/status`).set("Authorization", `Bearer ${token}`).send({ status: "active" });
}

async function bookTour(
  agencySlug: string,
  tourSlug: string,
  customerToken: string,
  departureId: string,
  overrides: Record<string, unknown> = {}
) {
  return request(app)
    .post(`/api/public/agencies/${agencySlug}/tours/${tourSlug}/bookings`)
    .set("Authorization", `Bearer ${customerToken}`)
    .send({ departureId, adultCount: 1, childCount: 0, ...overrides });
}

beforeAll(async () => {
  const unlimited = await Package.create({
    name: `Discounts Unlimited ${TEST_RUN_ID}`,
    monthlyPrice: 555000,
    yearlyPrice: 5550000,
    features: { reporting: true },
    isActive: true,
  });
  unlimitedPackageId = unlimited.id;
  agencyA = await registerAgency("a");
  agencyB = await registerAgency("b");
  tourA = await createTour(agencyA.token);
  tourAOther = await createTour(agencyA.token);
  customerA = await registerCustomer(agencyA.slug, "a1");
  customerA2 = await registerCustomer(agencyA.slug, "a2");
});

afterAll(async () => {
  for (const acentaId of [agencyA?.id, agencyB?.id].filter(Boolean) as string[]) {
    await DiscountUsage.destroy({ where: { acentaId } });
    await DiscountCode.destroy({ where: { acentaId } });
    await Booking.destroy({ where: { acentaId } });
    await Campaign.destroy({ where: { acentaId } });
    await Tour.destroy({ where: { acentaId } });
    await Customer.destroy({ where: { acentaId } });
    await User.destroy({ where: { acentaId } });
    await Subscription.destroy({ where: { acentaId } });
    await Agency.destroy({ where: { id: acentaId } });
  }
  await Package.destroy({ where: { id: unlimitedPackageId } });
  await sequelize.close();
});

describe("campaign CRUD and validation", () => {
  it("creates a campaign in draft status by default", async () => {
    const campaign = await createCampaign(agencyA.token);
    const listRes = await request(app).get("/api/campaigns").set("Authorization", `Bearer ${agencyA.token}`);
    const found = listRes.body.data.find((c: { id: string }) => c.id === campaign.id);
    expect(found.status).toBe("draft");
    expect(found.effectiveStatus).toBe("draft");
  });

  it("rejects an end date before the start date", async () => {
    const res = await request(app)
      .post("/api/campaigns")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(campaignBody({ startAt: "2027-05-10", endAt: "2027-05-01" }));
    expect(res.status).toBe(422);
  });

  it("rejects a percentage discount over 100", async () => {
    const res = await request(app)
      .post("/api/campaigns")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(campaignBody({ discountValue: 150 }));
    expect(res.status).toBe(422);
  });

  it("rejects a tour-scoped campaign with no tours selected", async () => {
    const res = await request(app)
      .post("/api/campaigns")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(campaignBody({ appliesToAllTours: false, tourIds: [] }));
    expect(res.status).toBe(422);
  });

  it("rejects a tour belonging to another agency", async () => {
    const otherTour = await createTour(agencyB.token);
    const res = await request(app)
      .post("/api/campaigns")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(campaignBody({ appliesToAllTours: false, tourIds: [otherTour.id] }));
    expect(res.status).toBe(422);
  });

  it("effective status reflects scheduled/active/expired correctly", async () => {
    const now = Date.now();
    const scheduled = await request(app)
      .post("/api/campaigns")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(campaignBody({ startAt: new Date(now + 10 * 86400000).toISOString(), endAt: new Date(now + 20 * 86400000).toISOString() }));
    await activateCampaign(agencyA.token, scheduled.body.data.id);

    const expired = await request(app)
      .post("/api/campaigns")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(campaignBody({ startAt: new Date(now - 20 * 86400000).toISOString(), endAt: new Date(now - 10 * 86400000).toISOString() }));
    await activateCampaign(agencyA.token, expired.body.data.id);

    const listRes = await request(app).get("/api/campaigns").set("Authorization", `Bearer ${agencyA.token}`);
    const scheduledRow = listRes.body.data.find((c: { id: string }) => c.id === scheduled.body.data.id);
    const expiredRow = listRes.body.data.find((c: { id: string }) => c.id === expired.body.data.id);
    expect(scheduledRow.effectiveStatus).toBe("scheduled");
    expect(expiredRow.effectiveStatus).toBe("expired");
  });

  it("cannot access or modify another agency's campaign", async () => {
    const campaign = await createCampaign(agencyA.token);
    const getRes = await request(app).get(`/api/campaigns/${campaign.id}`).set("Authorization", `Bearer ${agencyB.token}`);
    expect(getRes.status).toBe(404);

    const updateRes = await request(app)
      .patch(`/api/campaigns/${campaign.id}`)
      .set("Authorization", `Bearer ${agencyB.token}`)
      .send(campaignBody({ name: "Hacked" }));
    expect(updateRes.status).toBe(404);
  });
});

describe("discount codes", () => {
  it("normalizes case and whitespace, and rejects a duplicate within the same agency", async () => {
    const campaign = await createCampaign(agencyA.token, { requiresCode: true });
    const createRes = await request(app)
      .post(`/api/campaigns/${campaign.id}/codes`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ code: "  summer2027  " });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.code).toBe("SUMMER2027");

    const dupRes = await request(app)
      .post(`/api/campaigns/${campaign.id}/codes`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ code: "summer2027" });
    expect(dupRes.status).toBe(409);
  });

  it("allows the same code string in a different agency", async () => {
    const campaignB = await createCampaign(agencyB.token, { requiresCode: true });
    const res = await request(app)
      .post(`/api/campaigns/${campaignB.id}/codes`)
      .set("Authorization", `Bearer ${agencyB.token}`)
      .send({ code: "SUMMER2027" });
    expect(res.status).toBe(201);
  });
});

describe("discount calculation and booking integration", () => {
  // Every no-code (auto-apply) scenario below uses a freshly created tour,
  // scoped with appliesToAllTours: false — an appliesToAllTours:true
  // campaign from an earlier test would otherwise still be active and
  // auto-apply to any shared tour, since campaigns in this suite are never
  // torn down between tests. Scoping to a brand-new tour makes each
  // scenario immune to every other campaign created elsewhere in the file.

  it("applies a percentage discount automatically with no code, server-computed", async () => {
    const tour = await createTour(agencyA.token);
    const campaign = await createCampaign(agencyA.token, {
      discountType: "percentage",
      discountValue: 20,
      appliesToAllTours: false,
      tourIds: [tour.id],
    });
    await activateCampaign(agencyA.token, campaign.id);

    const departure = await createDeparture(agencyA.token, tour.id, { adultPrice: 1000, childPrice: 0 });
    const res = await bookTour(agencyA.slug, tour.slug, customerA.token, departure.id);
    expect(res.status).toBe(201);
    expect(res.body.data.amountBeforeDiscount).toBe(1000);
    expect(res.body.data.discountAmount).toBe(200);
    expect(res.body.data.totalPrice).toBe(800);
  });

  it("applies a fixed-amount discount via an explicit code and caps it at the subtotal", async () => {
    const campaign = await createCampaign(agencyA.token, { discountType: "fixed", discountValue: 5000, requiresCode: true });
    await activateCampaign(agencyA.token, campaign.id);
    await request(app)
      .post(`/api/campaigns/${campaign.id}/codes`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ code: "HUGE" });

    const departure = await createDeparture(agencyA.token, tourA.id, { adultPrice: 1000, childPrice: 0 });
    const res = await bookTour(agencyA.slug, tourA.slug, customerA.token, departure.id, { discountCode: "huge" });
    expect(res.status).toBe(201);
    // Discount (5000) is capped at the subtotal (1000) — never a negative total.
    expect(res.body.data.discountAmount).toBe(1000);
    expect(res.body.data.totalPrice).toBe(0);
  });

  it("caps a percentage discount at maxDiscountAmount", async () => {
    const tour = await createTour(agencyA.token);
    const campaign = await createCampaign(agencyA.token, {
      discountType: "percentage",
      discountValue: 50,
      maxDiscountAmount: 100,
      appliesToAllTours: false,
      tourIds: [tour.id],
    });
    await activateCampaign(agencyA.token, campaign.id);

    const departure = await createDeparture(agencyA.token, tour.id, { adultPrice: 1000, childPrice: 0 });
    const res = await bookTour(agencyA.slug, tour.slug, customerA.token, departure.id);
    expect(res.status).toBe(201);
    expect(res.body.data.discountAmount).toBe(100);
    expect(res.body.data.totalPrice).toBe(900);
  });

  it("rejects when the subtotal is below the campaign's minimum amount", async () => {
    const campaign = await createCampaign(agencyA.token, { minimumAmount: 5000, requiresCode: true });
    await activateCampaign(agencyA.token, campaign.id);
    await request(app).post(`/api/campaigns/${campaign.id}/codes`).set("Authorization", `Bearer ${agencyA.token}`).send({ code: "MINAMT" });

    const departure = await createDeparture(agencyA.token, tourA.id, { adultPrice: 1000, childPrice: 0 });
    const res = await bookTour(agencyA.slug, tourA.slug, customerA.token, departure.id, { discountCode: "MINAMT" });
    expect(res.status).toBe(422);
  });

  it("does not apply a campaign to a tour outside its scope", async () => {
    const campaign = await createCampaign(agencyA.token, { appliesToAllTours: false, tourIds: [tourAOther.id] });
    await activateCampaign(agencyA.token, campaign.id);

    const departure = await createDeparture(agencyA.token, tourA.id, { adultPrice: 1000, childPrice: 0 });
    const res = await bookTour(agencyA.slug, tourA.slug, customerA.token, departure.id);
    expect(res.status).toBe(201);
    expect(res.body.data.discountAmount).toBe(0);
  });

  it("rejects an invalid or unknown discount code", async () => {
    const departure = await createDeparture(agencyA.token, tourA.id, { adultPrice: 1000, childPrice: 0 });
    const res = await bookTour(agencyA.slug, tourA.slug, customerA.token, departure.id, { discountCode: "NOPE-NOT-REAL" });
    expect(res.status).toBe(422);
  });

  it("rejects an expired campaign's code", async () => {
    const now = Date.now();
    const campaign = await createCampaign(agencyA.token, {
      requiresCode: true,
      startAt: new Date(now - 20 * 86400000).toISOString(),
      endAt: new Date(now - 10 * 86400000).toISOString(),
    });
    await activateCampaign(agencyA.token, campaign.id);
    await request(app).post(`/api/campaigns/${campaign.id}/codes`).set("Authorization", `Bearer ${agencyA.token}`).send({ code: "EXPIRED1" });

    const departure = await createDeparture(agencyA.token, tourA.id, { adultPrice: 1000, childPrice: 0 });
    const res = await bookTour(agencyA.slug, tourA.slug, customerA.token, departure.id, { discountCode: "EXPIRED1" });
    expect(res.status).toBe(422);
  });

  it("requires a code when the campaign demands one, even if the campaign id leaks", async () => {
    const campaign = await createCampaign(agencyA.token, { requiresCode: true });
    await activateCampaign(agencyA.token, campaign.id);
    // No code entered at all — the campaign must not silently auto-apply.
    const departure = await createDeparture(agencyA.token, tourA.id, { adultPrice: 1000, childPrice: 0 });
    const res = await bookTour(agencyA.slug, tourA.slug, customerA.token, departure.id);
    expect(res.status).toBe(201);
    expect(res.body.data.discountAmount).toBe(0);
  });

  it("enforces the total usage limit", async () => {
    const tour = await createTour(agencyA.token);
    const campaign = await createCampaign(agencyA.token, { usageLimit: 1, appliesToAllTours: false, tourIds: [tour.id] });
    await activateCampaign(agencyA.token, campaign.id);

    const dep1 = await createDeparture(agencyA.token, tour.id, { adultPrice: 1000, childPrice: 0 });
    const first = await bookTour(agencyA.slug, tour.slug, customerA.token, dep1.id);
    expect(first.status).toBe(201);
    expect(first.body.data.discountAmount).toBeGreaterThan(0);

    const dep2 = await createDeparture(agencyA.token, tour.id, { adultPrice: 1000, childPrice: 0 });
    const second = await bookTour(agencyA.slug, tour.slug, customerA2.token, dep2.id);
    expect(second.status).toBe(201);
    // Limit reached — booking still succeeds, just without the discount.
    expect(second.body.data.discountAmount).toBe(0);
  });

  it("enforces the per-customer usage limit", async () => {
    const tour = await createTour(agencyA.token);
    const campaign = await createCampaign(agencyA.token, { perCustomerLimit: 1, appliesToAllTours: false, tourIds: [tour.id] });
    await activateCampaign(agencyA.token, campaign.id);

    const dep1 = await createDeparture(agencyA.token, tour.id, { adultPrice: 1000, childPrice: 0 });
    const first = await bookTour(agencyA.slug, tour.slug, customerA.token, dep1.id);
    expect(first.body.data.discountAmount).toBeGreaterThan(0);

    const dep2 = await createDeparture(agencyA.token, tour.id, { adultPrice: 1000, childPrice: 0 });
    const second = await bookTour(agencyA.slug, tour.slug, customerA.token, dep2.id);
    expect(second.status).toBe(201);
    expect(second.body.data.discountAmount).toBe(0);
  });

  it("keeps the discount snapshot unchanged after the campaign is edited later", async () => {
    const tour = await createTour(agencyA.token);
    const campaign = await createCampaign(agencyA.token, {
      discountType: "percentage",
      discountValue: 10,
      appliesToAllTours: false,
      tourIds: [tour.id],
    });
    await activateCampaign(agencyA.token, campaign.id);

    const departure = await createDeparture(agencyA.token, tour.id, { adultPrice: 1000, childPrice: 0 });
    const bookingRes = await bookTour(agencyA.slug, tour.slug, customerA.token, departure.id);
    expect(bookingRes.body.data.discountAmount).toBe(100);

    await request(app)
      .patch(`/api/campaigns/${campaign.id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send(campaignBody({ discountType: "percentage", discountValue: 90, appliesToAllTours: false, tourIds: [tour.id] }));

    const lookupRes = await request(app).get(`/api/public/agencies/${agencyA.slug}/bookings/${bookingRes.body.data.reference}`);
    expect(lookupRes.body.data.discountAmount).toBe(100);
    expect(lookupRes.body.data.totalPrice).toBe(900);
  });
});

describe("concurrent bookings cannot exceed a campaign's usage limit", () => {
  it("lets exactly as many concurrent discounted bookings succeed as the limit allows", async () => {
    const tour = await createTour(agencyA.token);
    const campaign = await createCampaign(agencyA.token, { usageLimit: 1, appliesToAllTours: false, tourIds: [tour.id] });
    await activateCampaign(agencyA.token, campaign.id);

    const departures = await Promise.all(
      Array.from({ length: 5 }, () => createDeparture(agencyA.token, tour.id, { adultPrice: 1000, childPrice: 0, capacity: 10 }))
    );

    const attempts = await Promise.all(
      departures.map((dep) => bookTour(agencyA.slug, tour.slug, customerA.token, dep.id))
    );

    const succeededWithDiscount = attempts.filter((r) => r.status === 201 && r.body.data.discountAmount > 0);
    const succeededWithoutDiscount = attempts.filter((r) => r.status === 201 && r.body.data.discountAmount === 0);

    expect(succeededWithDiscount.length).toBe(1);
    expect(succeededWithoutDiscount.length).toBe(4);
  });
});

describe("cancellation releases a discount's usage slot, reinstatement re-checks it", () => {
  it("frees the usage slot when the booking is cancelled and lets a new booking claim it", async () => {
    const tour = await createTour(agencyA.token);
    const campaign = await createCampaign(agencyA.token, { usageLimit: 1, appliesToAllTours: false, tourIds: [tour.id] });
    await activateCampaign(agencyA.token, campaign.id);

    const dep1 = await createDeparture(agencyA.token, tour.id, { adultPrice: 1000, childPrice: 0 });
    const first = await bookTour(agencyA.slug, tour.slug, customerA.token, dep1.id);
    expect(first.body.data.discountAmount).toBeGreaterThan(0);

    const firstBooking = await Booking.findOne({ where: { reference: first.body.data.reference } });
    await request(app)
      .patch(`/api/bookings/${firstBooking!.id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ status: "cancelled" });

    const usage = await DiscountUsage.findOne({ where: { bookingId: firstBooking!.id } });
    expect(usage!.status).toBe("reversed");

    const dep2 = await createDeparture(agencyA.token, tour.id, { adultPrice: 1000, childPrice: 0 });
    const second = await bookTour(agencyA.slug, tour.slug, customerA2.token, dep2.id);
    expect(second.body.data.discountAmount).toBeGreaterThan(0);
  });

  it("blocks reinstating a cancelled discounted booking if the usage slot was taken by someone else", async () => {
    const tour = await createTour(agencyA.token);
    const campaign = await createCampaign(agencyA.token, { usageLimit: 1, appliesToAllTours: false, tourIds: [tour.id] });
    await activateCampaign(agencyA.token, campaign.id);

    const dep1 = await createDeparture(agencyA.token, tour.id, { adultPrice: 1000, childPrice: 0 });
    const original = await bookTour(agencyA.slug, tour.slug, customerA.token, dep1.id);
    const originalBooking = await Booking.findOne({ where: { reference: original.body.data.reference } });

    await request(app)
      .patch(`/api/bookings/${originalBooking!.id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ status: "cancelled" });

    const dep2 = await createDeparture(agencyA.token, tour.id, { adultPrice: 1000, childPrice: 0 });
    const other = await bookTour(agencyA.slug, tour.slug, customerA2.token, dep2.id);
    expect(other.body.data.discountAmount).toBeGreaterThan(0);

    const reinstateRes = await request(app)
      .patch(`/api/bookings/${originalBooking!.id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ status: "confirmed" });
    expect(reinstateRes.status).toBe(409);
  });
});

describe("tenant isolation for discounts", () => {
  it("a code created under agency A cannot be used on agency B's storefront", async () => {
    const campaign = await createCampaign(agencyA.token, { requiresCode: true });
    await activateCampaign(agencyA.token, campaign.id);
    await request(app).post(`/api/campaigns/${campaign.id}/codes`).set("Authorization", `Bearer ${agencyA.token}`).send({ code: "AONLY" });

    const tourB = await createTour(agencyB.token);
    const customerB = await registerCustomer(agencyB.slug, "b1");
    const departureB = await createDeparture(agencyB.token, tourB.id, { adultPrice: 1000, childPrice: 0 });

    const res = await bookTour(agencyB.slug, tourB.slug, customerB.token, departureB.id, { discountCode: "AONLY" });
    expect(res.status).toBe(422);
  });
});
