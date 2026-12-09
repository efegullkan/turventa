import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { LEGAL_VERSION } from "@turventa/shared";
import { app } from "../app";
import { env } from "../config/env";
import { sequelize, Agency, AuthToken, Booking, Package, User } from "../models";
import { purgeAgencyData } from "../services/billing.service";
import { clearOutbox, getOutbox } from "../services/mailer.service";

const TEST_RUN_ID = Date.now();
const agencyIds: string[] = [];
let plan: Package;

function bearer(token: string) {
  return { Authorization: `Bearer ${token}` };
}

function tokenFromMail(match: (subject: string) => boolean): string {
  const mail = [...getOutbox()].reverse().find((m) => match(m.subject));
  expect(mail, "expected an email to have been sent").toBeDefined();
  const found = mail!.text.match(/token=([a-f0-9]{64})/);
  expect(found, "email should contain a link with a token").not.toBeNull();
  return found![1];
}

async function registerOwner(suffix: string, email = `account-${suffix}-${TEST_RUN_ID}@turventa.local`) {
  const res = await request(app)
    .post("/api/auth/register")
    .send({ acceptedTerms: true, agencyName: `Account ${suffix} ${TEST_RUN_ID}`, firstName: "Ana", lastName: "Yönetici", email, password: "ownerpass123", packageId: plan.id });
  expect(res.status).toBe(201);
  agencyIds.push(res.body.data.agency.id);
  return { email, token: res.body.data.token as string, userId: res.body.data.user.id as string, slug: res.body.data.agency.slug as string, agencyId: res.body.data.agency.id as string };
}

beforeAll(async () => {
  plan = await Package.create({ name: `Account Plan ${TEST_RUN_ID}`, monthlyPrice: 222201, yearlyPrice: 1, features: { reporting: true }, isActive: true });
});

beforeEach(() => {
  clearOutbox();
});

afterEach(() => {
  env.supportEmail = "";
});

afterAll(async () => {
  for (const id of agencyIds) if (await Agency.findByPk(id)) await purgeAgencyData(id);
  await Package.destroy({ where: { id: plan.id } });
  await sequelize.close();
});

describe("password reset", () => {
  it("answers the same for unknown addresses and sends nothing", async () => {
    const res = await request(app).post("/api/auth/forgot-password").send({ email: `nobody-${TEST_RUN_ID}@turventa.local` });
    expect(res.status).toBe(200);
    expect(getOutbox().filter((m) => m.subject.includes("şifre sıfırlama"))).toHaveLength(0);

    const empty = await request(app).post("/api/auth/forgot-password").send({});
    expect(empty.status).toBe(200);
  });

  it("emails a one-time link that sets a new password and signs old sessions out", async () => {
    const owner = await registerOwner("reset");
    clearOutbox();

    const asked = await request(app).post("/api/auth/forgot-password").send({ email: owner.email.toUpperCase() });
    expect(asked.status).toBe(200);
    const mail = getOutbox().find((m) => m.subject.includes("şifre sıfırlama"));
    expect(mail?.to).toBe(owner.email);
    const token = tokenFromMail((subject) => subject.includes("şifre sıfırlama"));

    const done = await request(app).post("/api/auth/reset-password").send({ token, password: "brandnewpass1" });
    expect(done.status).toBe(200);

    // the link works once
    expect((await request(app).post("/api/auth/reset-password").send({ token, password: "anotherpass12" })).status).toBe(400);

    // new password in, old password and the old session out
    expect((await request(app).post("/api/auth/login").send({ email: owner.email, password: "brandnewpass1" })).status).toBe(200);
    expect((await request(app).post("/api/auth/login").send({ email: owner.email, password: "ownerpass123" })).status).toBe(401);
    expect((await request(app).get("/api/auth/me").set(bearer(owner.token))).status).toBe(401);
  });

  it("rejects an expired, forged or weak request", async () => {
    const owner = await registerOwner("reset-bad");
    await request(app).post("/api/auth/forgot-password").send({ email: owner.email });
    const token = tokenFromMail((subject) => subject.includes("şifre sıfırlama"));

    expect((await request(app).post("/api/auth/reset-password").send({ token, password: "short" })).status).toBe(422);
    expect((await request(app).post("/api/auth/reset-password").send({ token: "f".repeat(64), password: "brandnewpass1" })).status).toBe(400);
    expect((await request(app).post("/api/auth/reset-password").send({ token: "nope", password: "brandnewpass1" })).status).toBe(400);

    await AuthToken.update({ expiresAt: new Date(Date.now() - 1000) }, { where: { userId: owner.userId, type: "password_reset" } });
    expect((await request(app).post("/api/auth/reset-password").send({ token, password: "brandnewpass1" })).status).toBe(400);
  });

  it("only the newest link works", async () => {
    const owner = await registerOwner("reset-twice");
    await request(app).post("/api/auth/forgot-password").send({ email: owner.email });
    const first = tokenFromMail((subject) => subject.includes("şifre sıfırlama"));
    await request(app).post("/api/auth/forgot-password").send({ email: owner.email });
    const second = tokenFromMail((subject) => subject.includes("şifre sıfırlama"));
    expect(second).not.toBe(first);

    expect((await request(app).post("/api/auth/reset-password").send({ token: first, password: "brandnewpass1" })).status).toBe(400);
    expect((await request(app).post("/api/auth/reset-password").send({ token: second, password: "brandnewpass1" })).status).toBe(200);
  });

  it("stores only a hash of the token", async () => {
    const owner = await registerOwner("reset-hash");
    await request(app).post("/api/auth/forgot-password").send({ email: owner.email });
    const token = tokenFromMail((subject) => subject.includes("şifre sıfırlama"));
    const stored = await AuthToken.findAll({ where: { userId: owner.userId, type: "password_reset" } });
    expect(stored.every((row) => row.tokenHash !== token && row.tokenHash.length === 64)).toBe(true);
  });
});

describe("changing the password", () => {
  it("signs other sessions out but keeps the current one working", async () => {
    const owner = await registerOwner("change");
    const res = await request(app).post("/api/auth/me/password").set(bearer(owner.token)).send({ currentPassword: "ownerpass123", newPassword: "changedpass123" });
    expect(res.status).toBe(200);
    expect((await request(app).get("/api/auth/me").set(bearer(owner.token))).status).toBe(401);
    expect((await request(app).get("/api/auth/me").set(bearer(res.body.data.token))).status).toBe(200);
  });

  it("refuses passwords bcrypt would silently truncate", async () => {
    const owner = await registerOwner("long");
    const res = await request(app).post("/api/auth/me/password").set(bearer(owner.token)).send({ currentPassword: "ownerpass123", newPassword: "x".repeat(73) });
    expect(res.status).toBe(422);
  });
});

describe("email verification", () => {
  it("emails a link at registration and marks the address verified when it is used", async () => {
    const owner = await registerOwner("verify");
    const me = await request(app).get("/api/auth/me").set(bearer(owner.token));
    expect(me.body.data.user.emailVerified).toBe(false);
    const token = tokenFromMail((subject) => subject.includes("doğrulama"));

    expect((await request(app).post("/api/auth/verify-email").send({ token })).status).toBe(200);
    expect((await request(app).get("/api/auth/me").set(bearer(owner.token))).body.data.user.emailVerified).toBe(true);
    expect((await request(app).post("/api/auth/verify-email").send({ token })).status).toBe(400);
  });

  it("can send the link again, but not in quick succession or once verified", async () => {
    const owner = await registerOwner("resend");
    const tooSoon = await request(app).post("/api/auth/resend-verification").set(bearer(owner.token));
    expect(tooSoon.status).toBe(429);

    await AuthToken.update({ createdAt: new Date(Date.now() - 5 * 60 * 1000) }, { where: { userId: owner.userId } });
    clearOutbox();
    expect((await request(app).post("/api/auth/resend-verification").set(bearer(owner.token))).status).toBe(200);
    const token = tokenFromMail((subject) => subject.includes("doğrulama"));

    await request(app).post("/api/auth/verify-email").send({ token });
    expect((await request(app).post("/api/auth/resend-verification").set(bearer(owner.token))).status).toBe(409);
  });

  it("treats a verified-by-reset address as verified, and existing accounts as verified", async () => {
    const owner = await registerOwner("reset-verifies");
    await request(app).post("/api/auth/forgot-password").send({ email: owner.email });
    const token = tokenFromMail((subject) => subject.includes("şifre sıfırlama"));
    await request(app).post("/api/auth/reset-password").send({ token, password: "brandnewpass1" });
    expect((await User.findByPk(owner.userId))?.emailVerifiedAt).not.toBeNull();
  });
});

describe("sign-in details", () => {
  it("matches the e-mail address regardless of case", async () => {
    const owner = await registerOwner("case");
    const res = await request(app).post("/api/auth/login").send({ email: owner.email.toUpperCase(), password: "ownerpass123" });
    expect(res.status).toBe(200);
  });

  it("will not register the same address twice in a different case", async () => {
    const owner = await registerOwner("dup");
    const res = await request(app)
      .post("/api/auth/register")
      .send({ acceptedTerms: true, agencyName: `Dup ${TEST_RUN_ID}`, firstName: "A", lastName: "B", email: owner.email.toUpperCase(), password: "ownerpass123" });
    expect(res.status).toBe(409);
  });
});

describe("booking emails", () => {
  async function setup(suffix: string) {
    const owner = await registerOwner(suffix);
    const h = bearer(owner.token);
    const categoryId = (await request(app).get("/api/tour-categories").set(h)).body.data[0].id;
    const tour = await request(app).post("/api/tours").set(h).send({
      name: `Mail Tour ${TEST_RUN_ID}-${suffix}`, shortDescription: "t", description: "t", location: "X", categoryId,
      pricePerPerson: 1000, durationDays: 2, durationNights: 1, capacity: 20, startDate: "2027-05-01", endDate: "2027-05-03", status: "published",
    });
    expect(tour.status).toBe(201);
    const departure = await request(app).post(`/api/tours/${tour.body.data.id}/departures`).set(h).send({
      startDate: "2027-05-01", endDate: "2027-05-03", capacity: 20, adultPrice: 1000, childPrice: 500, status: "active",
    });
    expect(departure.status).toBe(201);
    const customerEmail = `customer-${suffix}-${TEST_RUN_ID}@turventa.local`;
    const customer = await request(app).post(`/api/public/agencies/${owner.slug}/auth/register`).send({
      firstName: "Müşteri", lastName: "Kişi", email: customerEmail, password: "customerpass123",
    });
    expect(customer.status).toBe(201);
    return { owner, h, tour: tour.body.data, departure: departure.body.data, customerEmail, customerToken: customer.body.data.token as string };
  }

  it("tells the customer and the agency about a new request, and the customer about the outcome", async () => {
    const ctx = await setup("booking");
    clearOutbox();

    const booked = await request(app)
      .post(`/api/public/agencies/${ctx.owner.slug}/tours/${ctx.tour.slug}/bookings`)
      .set(bearer(ctx.customerToken))
      .send({ departureId: ctx.departure.id, adultCount: 2, childCount: 0 });
    expect(booked.status).toBe(201);
    const reference = booked.body.data.reference as string;

    const toCustomer = getOutbox().find((m) => m.to === ctx.customerEmail);
    expect(toCustomer?.subject).toContain("rezervasyon talebiniz alındı");
    expect(toCustomer?.text).toContain(reference);
    expect(toCustomer?.text).toContain(`/agency/${ctx.owner.slug}/rezervasyon/${reference}`);

    const toAgency = getOutbox().find((m) => Array.isArray(m.to) && m.to.includes(ctx.owner.email));
    expect(toAgency?.subject).toContain("Yeni rezervasyon talebi");
    expect(toAgency?.text).toContain(reference);

    clearOutbox();
    const stored = await Booking.findOne({ where: { reference } });
    const confirmed = await request(app).patch(`/api/bookings/${stored!.id}`).set(ctx.h).send({ status: "confirmed" });
    expect(confirmed.status).toBe(200);
    const outcome = getOutbox().find((m) => m.to === ctx.customerEmail);
    expect(outcome?.subject).toContain("onaylandı");
  });

  it("stays quiet for bookings the agency entered itself", async () => {
    const ctx = await setup("desk");
    const customers = await request(app).post("/api/customers").set(ctx.h).send({ firstName: "Telefon", lastName: "Müşterisi", email: `phone-${TEST_RUN_ID}@turventa.local` });
    expect(customers.status).toBe(201);
    clearOutbox();

    const created = await request(app).post("/api/bookings").set(ctx.h).send({
      tourId: ctx.tour.id, departureId: ctx.departure.id, customerId: customers.body.data.id, adultCount: 1, childCount: 0, status: "pending",
    });
    expect(created.status).toBe(201);
    await request(app).patch(`/api/bookings/${created.body.data.id}`).set(ctx.h).send({ status: "confirmed" });
    expect(getOutbox()).toHaveLength(0);
  });
});

describe("contact form (POST /api/public/support)", () => {
  const message = { name: "Ayşe Yılmaz", email: "ayse@example.com", topic: "Plan ve ödeme", message: "Planımı yükseltmek istiyorum, nasıl yapabilirim?" };

  it("reports whether the form is on", async () => {
    env.supportEmail = "";
    expect((await request(app).get("/api/public/support")).body.data.enabled).toBe(false);
    env.supportEmail = "destek@turventa.local";
    expect((await request(app).get("/api/public/support")).body.data.enabled).toBe(true);
  });

  it("is off until a support address is configured", async () => {
    env.supportEmail = "";
    const res = await request(app).post("/api/public/support").send(message);
    expect(res.status).toBe(503);
    expect(getOutbox()).toHaveLength(0);
  });

  it("delivers a valid message to the support address, with the sender as reply-to", async () => {
    env.supportEmail = "destek@turventa.local";
    const res = await request(app).post("/api/public/support").send(message);
    expect(res.status).toBe(200);
    const mail = getOutbox()[0];
    expect(mail.to).toBe("destek@turventa.local");
    expect(mail.replyTo).toBe("ayse@example.com");
    expect(mail.text).toContain("Planımı yükseltmek istiyorum");
  });

  it("validates input and silently drops what a bot filled in", async () => {
    env.supportEmail = "destek@turventa.local";
    expect((await request(app).post("/api/public/support").send({ ...message, email: "not-an-email" })).status).toBe(422);
    expect((await request(app).post("/api/public/support").send({ ...message, message: "kısa" })).status).toBe(422);
    expect((await request(app).post("/api/public/support").send({ ...message, name: "" })).status).toBe(422);

    const bot = await request(app).post("/api/public/support").send({ ...message, website: "http://spam.example" });
    expect(bot.status).toBe(200);
    expect(getOutbox()).toHaveLength(0);
  });

  it("escapes what people type before it goes into the email", async () => {
    env.supportEmail = "destek@turventa.local";
    await request(app).post("/api/public/support").send({ ...message, message: "<script>alert(1)</script> merhaba nasılsınız" });
    expect(getOutbox()[0].html).not.toContain("<script>");
    expect(getOutbox()[0].html).toContain("&lt;script&gt;");
  });
});

describe("accepting the terms at sign-up", () => {
  const body = (suffix: string) => ({
    agencyName: `Terms ${suffix} ${TEST_RUN_ID}`,
    firstName: "Ana",
    lastName: "Yönetici",
    email: `terms-${suffix}-${TEST_RUN_ID}@turventa.local`,
    password: "ownerpass123",
    packageId: plan.id,
  });

  it("refuses to create an account without acceptance", async () => {
    for (const extra of [{}, { acceptedTerms: false }, { acceptedTerms: "true" }]) {
      const res = await request(app).post("/api/auth/register").send({ ...body("none"), ...extra });
      expect(res.status).toBe(422);
      expect(res.body.message).toContain("Kullanım Şartları");
    }
    expect(await User.count({ where: { email: body("none").email } })).toBe(0);
  });

  it("records when and which version was accepted", async () => {
    const res = await request(app).post("/api/auth/register").send({ ...body("ok"), acceptedTerms: true });
    expect(res.status).toBe(201);
    agencyIds.push(res.body.data.agency.id);
    const user = await User.findByPk(res.body.data.user.id);
    expect(user?.termsAcceptedAt).not.toBeNull();
    expect(user?.termsVersion).toBe(LEGAL_VERSION);
  });
});
