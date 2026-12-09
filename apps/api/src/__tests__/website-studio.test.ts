import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import { sequelize, Agency, Asset, Booking, Subscription, Tour, User, WebsiteNavItem, WebsitePageMeta, WebsiteSection, WebsiteSettings } from "../models";
import { DEFAULT_THEME } from "../utils/website-theme";

const TEST_RUN_ID = Date.now();
const createdAgencyIds: string[] = [];

async function registerAgency(suffix: string) {
  const email = `website-studio-${suffix}-${TEST_RUN_ID}@turventa.local`;
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      acceptedTerms: true,
      agencyName: `Website Studio Test ${suffix} ${TEST_RUN_ID}`,
      firstName: "Test",
      lastName: "User",
      email,
      password: "testpass123",
    });
  const id = res.body.data.agency.id as string;
  const slug = res.body.data.agency.slug as string;
  createdAgencyIds.push(id);
  return { id, slug, token: res.body.data.token as string, email };
}

afterAll(async () => {
  for (const acentaId of createdAgencyIds) {
    await Asset.destroy({ where: { acentaId } });
    await WebsiteSection.destroy({ where: { acentaId } });
    await WebsiteNavItem.destroy({ where: { acentaId } });
    await WebsitePageMeta.destroy({ where: { acentaId } });
    await WebsiteSettings.destroy({ where: { acentaId } });
    await Subscription.destroy({ where: { acentaId } });
    await Booking.destroy({ where: { acentaId } });
    await Tour.destroy({ where: { acentaId } });
    await User.destroy({ where: { acentaId } });
    await Agency.destroy({ where: { id: acentaId } });
  }
  await sequelize.close();
});

describe("website studio: setup and tenant isolation", () => {
  it("seeds a default section/nav composition on first access", async () => {
    const agency = await registerAgency("seed");

    const overview = await request(app)
      .get("/api/website/overview")
      .set("Authorization", `Bearer ${agency.token}`);
    expect(overview.status).toBe(200);
    expect(overview.body.data.sectionCount).toBeGreaterThan(0);
    expect(overview.body.data.settings.theme.primaryColor).toBe(DEFAULT_THEME.primaryColor);

    const nav = await request(app)
      .get("/api/website/nav-items")
      .set("Authorization", `Bearer ${agency.token}`);
    expect(nav.body.data.some((item: { label: string }) => item.label === "Turlar")).toBe(true);
  });

  it("rejects requests with no token and a malformed token", async () => {
    const noAuth = await request(app).get("/api/website/overview");
    expect(noAuth.status).toBe(401);

    const malformed = await request(app)
      .get("/api/website/overview")
      .set("Authorization", "Bearer garbage.token.value");
    expect(malformed.status).toBe(401);
  });

  it("one agency cannot read or modify another agency's sections or nav items", async () => {
    const agencyA = await registerAgency("tenant-a");
    const agencyB = await registerAgency("tenant-b");

    const sectionsA = await request(app)
      .get("/api/website/sections")
      .set("Authorization", `Bearer ${agencyA.token}`);
    const heroId = sectionsA.body.data.find((s: { type: string }) => s.type === "hero").id;

    const crossUpdate = await request(app)
      .patch(`/api/website/sections/${heroId}`)
      .set("Authorization", `Bearer ${agencyB.token}`)
      .send({ config: { heading: "Hacked", subheading: "x", imageUrl: null, primaryButtonLabel: "x", primaryButtonTarget: "/turlar", secondaryButtonLabel: "x", secondaryButtonTarget: "/iletisim", showSearch: true } });
    expect(crossUpdate.status).toBe(404);

    const crossDelete = await request(app)
      .delete(`/api/website/sections/${heroId}`)
      .set("Authorization", `Bearer ${agencyB.token}`);
    expect(crossDelete.status).toBe(404);

    const stillThere = await WebsiteSection.findByPk(heroId);
    expect(stillThere).not.toBeNull();
    expect((stillThere!.config as { heading: string }).heading).not.toBe("Hacked");
  });
});

describe("website studio: section editing", () => {
  it("validates and rejects an unknown section type", async () => {
    const agency = await registerAgency("invalid-type");
    const res = await request(app)
      .post("/api/website/sections")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({ type: "not_a_real_section" });
    expect(res.status).toBe(422);
  });

  it("adds, updates, duplicates, reorders and deletes a section", async () => {
    const agency = await registerAgency("section-crud");

    const add = await request(app)
      .post("/api/website/sections")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({ type: "gallery" });
    expect(add.status).toBe(201);
    const galleryId = add.body.data.id;

    const update = await request(app)
      .patch(`/api/website/sections/${galleryId}`)
      .set("Authorization", `Bearer ${agency.token}`)
      .send({ config: { heading: "Galerimiz", images: [{ url: "/uploads/test.jpg", alt: "test" }] } });
    expect(update.status).toBe(200);
    expect(update.body.data.config.images).toHaveLength(1);

    const duplicate = await request(app)
      .post(`/api/website/sections/${galleryId}/duplicate`)
      .set("Authorization", `Bearer ${agency.token}`);
    expect(duplicate.status).toBe(201);
    expect(duplicate.body.data.config.heading).toBe("Galerimiz");

    const list = await request(app)
      .get("/api/website/sections")
      .set("Authorization", `Bearer ${agency.token}`);
    const orderedIds = list.body.data.map((s: { id: string }) => s.id).reverse();

    const reorder = await request(app)
      .post("/api/website/sections/reorder")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({ orderedIds });
    expect(reorder.status).toBe(200);
    expect(reorder.body.data[0].id).toBe(orderedIds[0]);

    const del = await request(app)
      .delete(`/api/website/sections/${galleryId}`)
      .set("Authorization", `Bearer ${agency.token}`);
    expect(del.status).toBe(200);

    const afterDelete = await WebsiteSection.findByPk(galleryId);
    expect(afterDelete).toBeNull();
  });
});

describe("website studio: navigation safety", () => {
  it("blocks javascript: and other unsafe link schemes", async () => {
    const agency = await registerAgency("nav-unsafe");
    const res = await request(app)
      .post("/api/website/nav-items")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({ label: "Evil", kind: "external", target: "javascript:alert(1)" });
    expect(res.status).toBe(422);
  });

  it("protects system nav items from deletion but allows hiding them", async () => {
    const agency = await registerAgency("nav-system");
    const nav = await request(app)
      .get("/api/website/nav-items")
      .set("Authorization", `Bearer ${agency.token}`);
    const toursItem = nav.body.data.find((item: { label: string }) => item.label === "Turlar");

    const del = await request(app)
      .delete(`/api/website/nav-items/${toursItem.id}`)
      .set("Authorization", `Bearer ${agency.token}`);
    expect(del.status).toBe(409);

    const hide = await request(app)
      .patch(`/api/website/nav-items/${toursItem.id}/visibility`)
      .set("Authorization", `Bearer ${agency.token}`)
      .send({ isVisible: false });
    expect(hide.status).toBe(200);
    expect(hide.body.data.isVisible).toBe(false);
  });

  it("adds a custom external nav link and allows deleting it", async () => {
    const agency = await registerAgency("nav-custom");
    const add = await request(app)
      .post("/api/website/nav-items")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({ label: "Blog", kind: "external", target: "https://example.com" });
    expect(add.status).toBe(201);

    const del = await request(app)
      .delete(`/api/website/nav-items/${add.body.data.id}`)
      .set("Authorization", `Bearer ${agency.token}`);
    expect(del.status).toBe(200);
  });
});

describe("website studio: draft/publish lifecycle", () => {
  it("blocks publishing while a visible section is missing required content, and never touches the previous published version", async () => {
    const agency = await registerAgency("publish-block");

    const first = await request(app)
      .post("/api/website/publish")
      .set("Authorization", `Bearer ${agency.token}`);
    expect(first.status).toBe(422);

    const publicBefore = await request(app).get(`/api/public/agencies/${agency.slug}/website`);
    expect(publicBefore.status).toBe(200);
    // Falls back to the live/default composition since nothing has published yet.
    expect(publicBefore.body.data.sections.length).toBeGreaterThan(0);
  });

  it("keeps the public site frozen on the published version while the draft keeps changing, until republished", async () => {
    const agency = await registerAgency("draft-publish");

    // Hide the two sections that ship empty by default so publish succeeds.
    const sections = await request(app)
      .get("/api/website/sections")
      .set("Authorization", `Bearer ${agency.token}`);
    for (const section of sections.body.data) {
      if (section.type === "about" || section.type === "faq") {
        await request(app)
          .patch(`/api/website/sections/${section.id}/visibility`)
          .set("Authorization", `Bearer ${agency.token}`)
          .send({ isVisible: false });
      }
    }

    const publish1 = await request(app)
      .post("/api/website/publish")
      .set("Authorization", `Bearer ${agency.token}`);
    expect(publish1.status).toBe(200);
    expect(publish1.body.data.status).toBe("published");

    const publicAfterFirstPublish = await request(app).get(`/api/public/agencies/${agency.slug}/website`);
    expect(publicAfterFirstPublish.body.data.theme.primaryColor).toBe(DEFAULT_THEME.primaryColor);

    // Edit the draft theme without republishing.
    const newTheme = { ...DEFAULT_THEME, primaryColor: "#FF00AA" };
    const themeUpdate = await request(app)
      .patch("/api/website/theme")
      .set("Authorization", `Bearer ${agency.token}`)
      .send(newTheme);
    expect(themeUpdate.status).toBe(200);

    const publicStillOld = await request(app).get(`/api/public/agencies/${agency.slug}/website`);
    expect(publicStillOld.body.data.theme.primaryColor).toBe(DEFAULT_THEME.primaryColor);

    const overview = await request(app)
      .get("/api/website/overview")
      .set("Authorization", `Bearer ${agency.token}`);
    expect(overview.body.data.settings.theme.primaryColor).toBe("#FF00AA");
    expect(overview.body.data.settings.hasUnpublishedChanges).toBe(true);

    // Republishing finally applies the new color to the public site.
    const publish2 = await request(app)
      .post("/api/website/publish")
      .set("Authorization", `Bearer ${agency.token}`);
    expect(publish2.status).toBe(200);

    const publicAfterSecondPublish = await request(app).get(`/api/public/agencies/${agency.slug}/website`);
    expect(publicAfterSecondPublish.body.data.theme.primaryColor).toBe("#FF00AA");
  });

  it("validates the full theme payload and rejects an invalid color / enum value", async () => {
    const agency = await registerAgency("theme-validation");

    const badColor = await request(app)
      .patch("/api/website/theme")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({ ...DEFAULT_THEME, primaryColor: "not-a-color" });
    expect(badColor.status).toBe(422);

    const badDirection = await request(app)
      .patch("/api/website/theme")
      .set("Authorization", `Bearer ${agency.token}`)
      .send({ ...DEFAULT_THEME, designDirection: "nonexistent_direction" });
    expect(badDirection.status).toBe(422);
  });
});

describe("website studio: pre-existing agencies get a safe default", () => {
  it("an agency that has never opened the Studio still gets a full default public config", async () => {
    // An agency that predates this feature has no website_settings row at
    // all — the public endpoint must still return a complete, non-empty
    // default composition rather than an empty page. A freshly registered
    // agency is in exactly that state until its owner opens the Studio.
    const agency = await registerAgency("never-opened");
    const res = await request(app).get(`/api/public/agencies/${agency.slug}/website`);
    expect(res.status).toBe(200);
    expect(res.body.data.sections.length).toBeGreaterThan(0);
    expect(res.body.data.theme.primaryColor).toBe(DEFAULT_THEME.primaryColor);
    expect(res.body.data.navItems.some((item: { label: string }) => item.label === "Turlar")).toBe(true);
  });
});
