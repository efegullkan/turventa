import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";
import { sequelize, Agency, Tour, TourCategory, User } from "../models";

const TEST_RUN_ID = Date.now();

let agencyA: { id: string; token: string };
let agencyB: { id: string; token: string };

const createdAgencyIds: string[] = [];

async function registerAgency(suffix: string) {
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      acceptedTerms: true,
      agencyName: `Tour Category Test ${suffix} ${TEST_RUN_ID}`,
      firstName: "Test",
      lastName: "User",
      email: `tour-category-${suffix}-${TEST_RUN_ID}@turventa.local`,
      password: "testpass123",
    });
  const id = res.body.data.agency.id as string;
  createdAgencyIds.push(id);
  return { id, token: res.body.data.token as string };
}

async function listCategories(token: string) {
  const res = await request(app).get("/api/tour-categories").set("Authorization", `Bearer ${token}`);
  return res.body.data as { id: string; name: string; tourCount: number }[];
}

async function createTour(token: string, categoryId: string, overrides: Record<string, unknown> = {}) {
  const res = await request(app)
    .post("/api/tours")
    .set("Authorization", `Bearer ${token}`)
    .send({
      name: `Tour Category Test Tour ${TEST_RUN_ID}-${Math.random().toString(36).slice(2, 7)}`,
      shortDescription: "t",
      description: "t",
      location: "X",
      categoryId,
      pricePerPerson: 1000,
      durationDays: 2,
      durationNights: 1,
      capacity: 10,
      startDate: "2026-12-01",
      endDate: "2026-12-03",
      status: "draft",
      ...overrides,
    });
  return res.body.data as { id: string };
}

beforeAll(async () => {
  agencyA = await registerAgency("a");
  agencyB = await registerAgency("b");
});

afterAll(async () => {
  for (const acentaId of createdAgencyIds) {
    await Tour.destroy({ where: { acentaId } });
    await TourCategory.destroy({ where: { acentaId } });
    await User.destroy({ where: { acentaId } });
    await Agency.destroy({ where: { id: acentaId } });
  }
  await sequelize.close();
});

describe("tour categories", () => {
  it("lazily seeds the 5 standard categories on first access, only once", async () => {
    const first = await listCategories(agencyA.token);
    expect(first.map((c) => c.name).sort()).toEqual(
      ["Deniz & Tekne", "Doğa & Macera", "Kültür & Tarih", "Şehir Turu", "Trekking"].sort()
    );
    expect(first.every((c) => c.tourCount === 0)).toBe(true);

    const second = await listCategories(agencyA.token);
    expect(second.length).toBe(5);
  });

  it("creates a category and rejects a case-insensitive duplicate name", async () => {
    const created = await request(app)
      .post("/api/tour-categories")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ name: "Kayak Turları" });
    expect(created.status).toBe(201);
    expect(created.body.data.name).toBe("Kayak Turları");
    expect(created.body.data.tourCount).toBe(0);

    const duplicate = await request(app)
      .post("/api/tour-categories")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ name: "kayak turları" });
    expect(duplicate.status).toBe(409);
  });

  it("renames a category", async () => {
    const created = await request(app)
      .post("/api/tour-categories")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ name: "Geçici İsim" });

    const renamed = await request(app)
      .patch(`/api/tour-categories/${created.body.data.id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ name: "Yeni İsim" });
    expect(renamed.status).toBe(200);
    expect(renamed.body.data.name).toBe("Yeni İsim");
  });

  it("deletes an empty category when more than one remains", async () => {
    const created = await request(app)
      .post("/api/tour-categories")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ name: "Silinecek Boş Kategori" });

    const deleted = await request(app)
      .delete(`/api/tour-categories/${created.body.data.id}`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(deleted.status).toBe(200);

    const remaining = await listCategories(agencyA.token);
    expect(remaining.find((c) => c.id === created.body.data.id)).toBeUndefined();
  });

  it("refuses to delete a category with linked tours unless a reassignment target is given, then moves the tours on retry", async () => {
    const categories = await listCategories(agencyB.token);
    const source = categories[0];
    const target = categories[1];

    const tour = await createTour(agencyB.token, source.id);

    const withoutReassign = await request(app)
      .delete(`/api/tour-categories/${source.id}`)
      .set("Authorization", `Bearer ${agencyB.token}`);
    expect(withoutReassign.status).toBe(422);

    const stillThere = await TourCategory.findByPk(source.id);
    expect(stillThere).not.toBeNull();
    const tourUnchanged = await Tour.findByPk(tour.id);
    expect(tourUnchanged?.categoryId).toBe(source.id);

    const withReassign = await request(app)
      .delete(`/api/tour-categories/${source.id}`)
      .set("Authorization", `Bearer ${agencyB.token}`)
      .send({ reassignToCategoryId: target.id });
    expect(withReassign.status).toBe(200);

    const deletedCategory = await TourCategory.findByPk(source.id);
    expect(deletedCategory).toBeNull();
    const movedTour = await Tour.findByPk(tour.id);
    expect(movedTour?.categoryId).toBe(target.id);
  });

  it("never allows deleting the last remaining category", async () => {
    const soleAgency = await registerAgency("sole");
    const categories = await listCategories(soleAgency.token);

    // Delete every category but the last one — each delete needs a
    // reassignment target for any tour-linked ones, but these are empty.
    for (let i = 0; i < categories.length - 1; i += 1) {
      const res = await request(app)
        .delete(`/api/tour-categories/${categories[i].id}`)
        .set("Authorization", `Bearer ${soleAgency.token}`);
      expect(res.status).toBe(200);
    }

    const last = categories[categories.length - 1];
    const res = await request(app)
      .delete(`/api/tour-categories/${last.id}`)
      .set("Authorization", `Bearer ${soleAgency.token}`);
    expect(res.status).toBe(422);

    const remaining = await listCategories(soleAgency.token);
    expect(remaining.length).toBe(1);
  });

  it("enforces tenant isolation — agency A cannot rename or delete agency B's category", async () => {
    const categoriesB = await listCategories(agencyB.token);
    const target = categoriesB[0];

    const renameAttempt = await request(app)
      .patch(`/api/tour-categories/${target.id}`)
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({ name: "Hacked" });
    expect(renameAttempt.status).toBe(404);

    const deleteAttempt = await request(app)
      .delete(`/api/tour-categories/${target.id}`)
      .set("Authorization", `Bearer ${agencyA.token}`);
    expect(deleteAttempt.status).toBe(404);

    const stillThere = await TourCategory.findByPk(target.id);
    expect(stillThere?.name).toBe(target.name);
  });

  it("rejects assigning a tour to another agency's category", async () => {
    const categoriesB = await listCategories(agencyB.token);

    const res = await request(app)
      .post("/api/tours")
      .set("Authorization", `Bearer ${agencyA.token}`)
      .send({
        name: `Cross Agency Category Tour ${TEST_RUN_ID}`,
        shortDescription: "t",
        description: "t",
        location: "X",
        categoryId: categoriesB[0].id,
        pricePerPerson: 100,
        durationDays: 1,
        durationNights: 0,
        capacity: 5,
        startDate: "2026-12-01",
        endDate: "2026-12-01",
        status: "draft",
      });
    expect(res.status).toBe(422);
  });
});
