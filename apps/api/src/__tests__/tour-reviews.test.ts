import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import { sequelize, Agency, Booking, Notification, Package, Subscription, TourReview } from "../models";
import { purgeAgencyData } from "../services/billing.service";

const TEST_RUN_ID = Date.now();
const agencyIds: string[] = [];
let plan: Package;

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

async function registerAgency(suffix: string) {
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      acceptedTerms: true,
      agencyName: `Reviews ${suffix} ${TEST_RUN_ID}`,
      firstName: "Ana",
      lastName: "Yönetici",
      email: `reviews-${suffix}-${TEST_RUN_ID}@turventa.local`,
      password: "ownerpass123",
      packageId: plan.id,
    });
  expect(res.status).toBe(201);
  agencyIds.push(res.body.data.agency.id);
  return { id: res.body.data.agency.id as string, slug: res.body.data.agency.slug as string, token: res.body.data.token as string };
}

async function registerCustomer(slug: string, suffix: string, lastName = "Yılmaz") {
  const res = await request(app).post(`/api/public/agencies/${slug}/auth/register`).send({
    firstName: "Ayşe",
    lastName,
    email: `rev-customer-${suffix}-${TEST_RUN_ID}@turventa.local`,
    password: "customerpass123",
  });
  expect(res.status).toBe(201);
  return { id: res.body.data.customer.id as string, token: res.body.data.token as string };
}

async function createTour(agency: { token: string }, suffix: string) {
  const h = bearer(agency.token);
  const categoryId = (await request(app).get("/api/tour-categories").set(h)).body.data[0].id;
  const tour = await request(app).post("/api/tours").set(h).send({
    name: `Review Tour ${suffix} ${TEST_RUN_ID}`, shortDescription: "t", description: "t", location: "X", categoryId,
    pricePerPerson: 1000, durationDays: 2, durationNights: 1, capacity: 20, startDate: "2027-05-01", endDate: "2027-05-03", status: "published",
  });
  expect(tour.status).toBe(201);
  const departure = await request(app).post(`/api/tours/${tour.body.data.id}/departures`).set(h).send({
    startDate: "2027-05-01", endDate: "2027-05-03", capacity: 20, adultPrice: 1000, childPrice: 500, status: "active",
  });
  expect(departure.status).toBe(201);
  return { id: tour.body.data.id as string, slug: tour.body.data.slug as string, departureId: departure.body.data.id as string };
}

const reviewsUrl = (slug: string, tourSlug: string) => `/api/public/agencies/${slug}/tours/${tourSlug}/reviews`;

beforeAll(async () => {
  plan = await Package.create({ name: `Reviews Plan ${TEST_RUN_ID}`, monthlyPrice: 111101, yearlyPrice: 1, features: { reporting: true }, isActive: true });
});

afterAll(async () => {
  for (const id of agencyIds) if (await Agency.findByPk(id)) await purgeAgencyData(id);
  await Package.destroy({ where: { id: plan.id } });
  await sequelize.close();
});

describe("writing and reading reviews", () => {
  it("shows nothing at first, needs a signed-in customer to write, and validates the rating", async () => {
    const agency = await registerAgency("basic");
    const tour = await createTour(agency, "basic");
    const url = reviewsUrl(agency.slug, tour.slug);

    const empty = await request(app).get(url);
    expect(empty.status).toBe(200);
    expect(empty.body.data.summary).toMatchObject({ average: null, count: 0 });
    expect(empty.body.data.items).toEqual([]);

    expect((await request(app).post(url).send({ rating: 5 })).status).toBe(401);

    const customer = await registerCustomer(agency.slug, "basic");
    for (const rating of [0, 6, 3.5, "five", null]) {
      expect((await request(app).post(url).set(bearer(customer.token)).send({ rating })).status, String(rating)).toBe(422);
    }
    expect((await request(app).post(url).set(bearer(customer.token)).send({ rating: 4, comment: "x".repeat(2001) })).status).toBe(422);
    expect((await request(app).post(url).set(bearer(customer.token)).send({ rating: 4, title: "x".repeat(121) })).status).toBe(422);
  });

  it("publishes a review under a shortened name and keeps one review per customer", async () => {
    const agency = await registerAgency("flow");
    const tour = await createTour(agency, "flow");
    const url = reviewsUrl(agency.slug, tour.slug);
    const ayse = await registerCustomer(agency.slug, "flow-a", "Yılmaz");
    const mehmet = await registerCustomer(agency.slug, "flow-m", "Öztürk");

    const first = await request(app).post(url).set(bearer(ayse.token)).send({ rating: 5, title: "Harika", comment: "Her şey çok güzeldi." });
    expect(first.status).toBe(201);
    expect((await request(app).post(url).set(bearer(mehmet.token)).send({ rating: 3 })).status).toBe(201);

    // writing again edits the same review
    const edited = await request(app).post(url).set(bearer(ayse.token)).send({ rating: 4, title: "İyiydi", comment: "Biraz yorucuydu." });
    expect(edited.status).toBe(200);
    expect(await TourReview.count({ where: { tourId: tour.id } })).toBe(2);

    const list = await request(app).get(url);
    expect(list.body.data.summary).toMatchObject({ average: 3.5, count: 2, distribution: { 3: 1, 4: 1, 5: 0 } });
    const names = list.body.data.items.map((item: { authorName: string }) => item.authorName);
    expect(names).toContain("Ayşe Y.");
    expect(names).toContain("Ayşe Ö."); // the second customer is also called Ayşe
    expect(JSON.stringify(list.body.data)).not.toContain("Yılmaz");

    const mine = await request(app).get(`${url}/mine`).set(bearer(ayse.token));
    expect(mine.body.data).toMatchObject({ rating: 4, title: "İyiydi" });
    expect((await request(app).get(`${url}/mine`)).status).toBe(401);
  });

  it("marks reviews from customers with a confirmed booking as verified", async () => {
    const agency = await registerAgency("verified");
    const tour = await createTour(agency, "verified");
    const url = reviewsUrl(agency.slug, tour.slug);
    const traveller = await registerCustomer(agency.slug, "verified-t");
    const stranger = await registerCustomer(agency.slug, "verified-s");

    const booked = await request(app)
      .post(`/api/public/agencies/${agency.slug}/tours/${tour.slug}/bookings`)
      .set(bearer(traveller.token))
      .send({ departureId: tour.departureId, adultCount: 1, childCount: 0 });
    expect(booked.status).toBe(201);

    // still pending: not yet a verified stay
    await request(app).post(url).set(bearer(traveller.token)).send({ rating: 5 });
    expect((await TourReview.findOne({ where: { customerId: traveller.id } }))?.verifiedBooking).toBe(false);

    const stored = await Booking.findOne({ where: { reference: booked.body.data.reference } });
    await request(app).patch(`/api/bookings/${stored!.id}`).set(bearer(agency.token)).send({ status: "confirmed" });
    await request(app).post(url).set(bearer(traveller.token)).send({ rating: 5, comment: "Onaylandıktan sonra yazdım" });
    await request(app).post(url).set(bearer(stranger.token)).send({ rating: 2 });

    const byCustomer = Object.fromEntries((await TourReview.findAll({ where: { tourId: tour.id } })).map((review) => [review.customerId, review.verifiedBooking]));
    expect(byCustomer[traveller.id]).toBe(true);
    expect(byCustomer[stranger.id]).toBe(false);
  });

  it("puts the average and count on the public tour payloads", async () => {
    const agency = await registerAgency("payload");
    const tour = await createTour(agency, "payload");
    const url = reviewsUrl(agency.slug, tour.slug);
    const one = await registerCustomer(agency.slug, "payload-1");
    const two = await registerCustomer(agency.slug, "payload-2");
    await request(app).post(url).set(bearer(one.token)).send({ rating: 5 });
    await request(app).post(url).set(bearer(two.token)).send({ rating: 4 });

    const detail = await request(app).get(`/api/tours/public/${agency.slug}/${tour.slug}`);
    expect(detail.body.data).toMatchObject({ ratingAverage: 4.5, ratingCount: 2 });
    const list = await request(app).get(`/api/tours/by-agency/${agency.slug}`);
    expect(list.body.data[0]).toMatchObject({ ratingAverage: 4.5, ratingCount: 2 });

    const other = await createTour(agency, "payload-unrated");
    const unrated = (await request(app).get(`/api/tours/by-agency/${agency.slug}`)).body.data.find((t: { id: string }) => t.id === other.id);
    expect(unrated).toMatchObject({ ratingAverage: null, ratingCount: 0 });
  });

  it("tells the agency about a new review", async () => {
    const agency = await registerAgency("notify");
    const tour = await createTour(agency, "notify");
    const customer = await registerCustomer(agency.slug, "notify");
    await request(app).post(reviewsUrl(agency.slug, tour.slug)).set(bearer(customer.token)).send({ rating: 5 });
    expect(await Notification.count({ where: { acentaId: agency.id, type: "new_review" } })).toBe(1);
  });
});

describe("agency moderation", () => {
  it("lets the agency list, hide, answer and re-show reviews", async () => {
    const agency = await registerAgency("moderate");
    const tour = await createTour(agency, "moderate");
    const url = reviewsUrl(agency.slug, tour.slug);
    const customer = await registerCustomer(agency.slug, "moderate");
    await request(app).post(url).set(bearer(customer.token)).send({ rating: 1, comment: "Kötü bir deneyim" });
    const h = bearer(agency.token);

    const list = await request(app).get("/api/reviews").set(h);
    expect(list.status).toBe(200);
    expect(list.body.data.items[0]).toMatchObject({ rating: 1, tourName: expect.stringContaining("Review Tour"), customerName: "Ayşe Yılmaz" });
    expect(list.body.data.stats).toMatchObject({ published: 1, hidden: 0, average: 1 });
    const id = list.body.data.items[0].id as string;

    // an answer is public
    expect((await request(app).patch(`/api/reviews/${id}`).set(h).send({ reply: "Üzgünüz, sizinle iletişime geçeceğiz." })).status).toBe(200);
    const answered = await request(app).get(url);
    expect(answered.body.data.items[0].agencyReply).toContain("Üzgünüz");
    expect(answered.body.data.items[0].agencyRepliedAt).not.toBeNull();

    // hiding removes it from the public list and from the average
    expect((await request(app).patch(`/api/reviews/${id}`).set(h).send({ status: "hidden" })).status).toBe(200);
    const hidden = await request(app).get(url);
    expect(hidden.body.data.items).toHaveLength(0);
    expect(hidden.body.data.summary).toMatchObject({ average: null, count: 0 });
    expect((await request(app).get(`/api/tours/public/${agency.slug}/${tour.slug}`)).body.data.ratingCount).toBe(0);
    expect((await request(app).get("/api/reviews?status=hidden").set(h)).body.data.items).toHaveLength(1);

    // editing does not undo the moderation
    await request(app).post(url).set(bearer(customer.token)).send({ rating: 5, comment: "Fikrimi değiştirdim" });
    expect((await request(app).get(url)).body.data.items).toHaveLength(0);

    expect((await request(app).patch(`/api/reviews/${id}`).set(h).send({ status: "published", reply: "" })).status).toBe(200);
    const shown = await request(app).get(url);
    expect(shown.body.data.items[0].agencyReply).toBeNull();
    expect(shown.body.data.summary.count).toBe(1);

    expect((await request(app).patch(`/api/reviews/${id}`).set(h).send({ status: "deleted" })).status).toBe(422);
  });

  it("keeps agencies and customers apart", async () => {
    const a = await registerAgency("iso-a");
    const b = await registerAgency("iso-b");
    const tourA = await createTour(a, "iso-a");
    const customerA = await registerCustomer(a.slug, "iso-a");
    const review = await request(app).post(reviewsUrl(a.slug, tourA.slug)).set(bearer(customerA.token)).send({ rating: 5 });
    expect(review.status).toBe(201);

    // another agency can neither see nor change it
    expect((await request(app).get("/api/reviews").set(bearer(b.token))).body.data.items).toHaveLength(0);
    expect((await request(app).patch(`/api/reviews/${review.body.data.id}`).set(bearer(b.token)).send({ status: "hidden" })).status).toBe(404);

    // a customer of agency A cannot review on agency B's site, nor review someone else's tour
    const tourB = await createTour(b, "iso-b");
    expect((await request(app).post(reviewsUrl(b.slug, tourB.slug)).set(bearer(customerA.token)).send({ rating: 1 })).status).toBe(401);
    expect((await request(app).post(reviewsUrl(a.slug, tourB.slug)).set(bearer(customerA.token)).send({ rating: 1 })).status).toBe(404);
  });

  it("needs tour permissions for staff, and is read-only once the subscription has run out", async () => {
    const agency = await registerAgency("perms");
    const tour = await createTour(agency, "perms");
    const customer = await registerCustomer(agency.slug, "perms");
    const review = await request(app).post(reviewsUrl(agency.slug, tour.slug)).set(bearer(customer.token)).send({ rating: 4 });
    const h = bearer(agency.token);

    const email = `rev-staff-${TEST_RUN_ID}@turventa.local`;
    await request(app).post("/api/team").set(h).send({ firstName: "E", lastName: "K", email, password: "memberpass123", permissions: ["bookings.view"] });
    const staff = (await request(app).post("/api/auth/login").send({ email, password: "memberpass123" })).body.data.token as string;
    expect((await request(app).get("/api/reviews").set(bearer(staff))).status).toBe(403);

    await Subscription.update({ status: "expired", currentPeriodEnd: new Date(Date.now() - 86_400_000) }, { where: { acentaId: agency.id } });
    expect((await request(app).get("/api/reviews").set(h)).status).toBe(200);
    expect((await request(app).patch(`/api/reviews/${review.body.data.id}`).set(h).send({ status: "hidden" })).status).toBe(402);
    // and a closed site shows no reviews at all
    expect((await request(app).get(reviewsUrl(agency.slug, tour.slug))).status).toBe(404);
  });
});

describe("answering reviews is a plan feature", () => {
  it("lets a plan without it read and hide reviews and take a reply down, but not write one", async () => {
    const noReplies = await Package.create({
      name: `No Replies ${TEST_RUN_ID}`,
      monthlyPrice: 111110,
      yearlyPrice: 1,
      features: { reporting: true, reviewReplies: false },
      isActive: true,
    });
    try {
      const res = await request(app)
        .post("/api/auth/register")
        .send({ acceptedTerms: true, agencyName: `Reviews NoReply ${TEST_RUN_ID}`, firstName: "Ana", lastName: "Yönetici", email: `reviews-noreply-${TEST_RUN_ID}@turventa.local`, password: "ownerpass123", packageId: noReplies.id });
      expect(res.status).toBe(201);
      agencyIds.push(res.body.data.agency.id);
      const agency = { id: res.body.data.agency.id as string, slug: res.body.data.agency.slug as string, token: res.body.data.token as string };
      const tour = await createTour(agency, "noreply");
      const customer = await registerCustomer(agency.slug, "noreply");
      const review = await request(app).post(reviewsUrl(agency.slug, tour.slug)).set(bearer(customer.token)).send({ rating: 4, comment: "Güzeldi" });
      const h = bearer(agency.token);

      const reply = await request(app).patch(`/api/reviews/${review.body.data.id}`).set(h).send({ reply: "Teşekkürler" });
      expect(reply.status).toBe(403);
      expect(reply.body.message).toContain("yanıt");
      expect((await request(app).patch(`/api/reviews/${review.body.data.id}`).set(h).send({ status: "hidden" })).status).toBe(200);
      expect((await request(app).patch(`/api/reviews/${review.body.data.id}`).set(h).send({ reply: null })).status).toBe(200);
    } finally {
      await Subscription.destroy({ where: { packageId: noReplies.id } });
      for (const id of agencyIds) if (await Agency.findByPk(id)) await purgeAgencyData(id);
      await Package.destroy({ where: { id: noReplies.id } });
    }
  });
});
