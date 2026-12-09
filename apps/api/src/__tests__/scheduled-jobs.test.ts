import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { app } from "../app";
import { sequelize, Agency, BlogPost, Subscription, User } from "../models";
import { putOnFullPlan, removeFullPlan } from "./helpers/full-plan";
import { startScheduledJobs } from "../jobs";

const TEST_RUN_ID = Date.now();
const createdAgencyIds: string[] = [];

async function registerAgency(suffix: string) {
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      acceptedTerms: true,
      agencyName: `Jobs Test ${suffix} ${TEST_RUN_ID}`,
      firstName: "Test",
      lastName: "User",
      email: `jobs-${suffix}-${TEST_RUN_ID}@turventa.local`,
      password: "testpass123",
    });
  const id = res.body.data.agency.id as string;
  createdAgencyIds.push(id);
  await putOnFullPlan(id);
  return { id, slug: res.body.data.agency.slug as string, token: res.body.data.token as string };
}

afterEach(() => {
  vi.useRealTimers();
});

afterAll(async () => {
  for (const acentaId of createdAgencyIds) {
    await BlogPost.destroy({ where: { acentaId } });
    await Subscription.destroy({ where: { acentaId } });
    await User.destroy({ where: { acentaId } });
    await Agency.destroy({ where: { id: acentaId } });
  }
  await removeFullPlan();
  await sequelize.close();
});

describe("scheduled job wiring", () => {
  it("runs the sweep at start and then on every interval, until stopped", async () => {
    vi.useFakeTimers();
    const sweep = vi.fn().mockResolvedValue(0);
    const stop = startScheduledJobs({ sweep, intervalMs: 1000 });

    await vi.advanceTimersByTimeAsync(0);
    expect(sweep).toHaveBeenCalledTimes(1); // right at boot, not an hour later

    await vi.advanceTimersByTimeAsync(3000);
    expect(sweep).toHaveBeenCalledTimes(4);

    stop();
    await vi.advanceTimersByTimeAsync(5000);
    expect(sweep).toHaveBeenCalledTimes(4);
  });

  it("survives a failing sweep and keeps its schedule", async () => {
    vi.useFakeTimers();
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const sweep = vi.fn().mockRejectedValueOnce(new Error("db down")).mockResolvedValue(0);
    const stop = startScheduledJobs({ sweep, intervalMs: 1000 });

    await vi.advanceTimersByTimeAsync(2000);
    expect(sweep).toHaveBeenCalledTimes(3);
    expect(consoleError).toHaveBeenCalledWith("refreshExpiredStatuses failed:", expect.any(Error));

    stop();
    consoleError.mockRestore();
  });

  it("really expires a lapsed trial in the database when it runs", async () => {
    const agency = await registerAgency("sweep");
    await Subscription.update({ status: "trial", trialEndsAt: new Date(Date.now() - 60_000) }, { where: { acentaId: agency.id } });

    const stop = startScheduledJobs({ intervalMs: 60_000 });
    await vi.waitFor(async () => {
      const subscription = await Subscription.findOne({ where: { acentaId: agency.id } });
      expect(subscription!.status).toBe("expired");
    });
    stop();

    // and the dashboard is read-only, the public site closed
    const write = await request(app).post("/api/tours").set("Authorization", `Bearer ${agency.token}`).send({});
    expect(write.status).toBe(402);
    const site = await request(app).get(`/api/agencies/site-status/${agency.slug}`);
    expect(site.body.data.state).toBe("unavailable");
  });
});

describe("scheduled blog posts", () => {
  it("stay hidden until their time, then show up publicly and flip to published on their own", async () => {
    const agency = await registerAgency("blog");
    const auth = { Authorization: `Bearer ${agency.token}` };

    const created = await request(app).post("/api/blog/posts").set(auth).send({ title: "Zamanlanmış Yazı", body: "İçerik." });
    const id = created.body.data.id as string;
    const scheduled = await request(app).post(`/api/blog/posts/${id}/schedule`).set(auth).send({ publishAt: new Date(Date.now() + 3_600_000).toISOString() });
    expect(scheduled.status).toBe(200);

    const publicList = () => request(app).get(`/api/public/agencies/${agency.slug}/blog/posts`);
    expect((await publicList()).body.data.items.map((post: { id: string }) => post.id)).not.toContain(id);

    // the clock passes the scheduled moment
    await BlogPost.update({ publishedAt: new Date(Date.now() - 1000) }, { where: { id } });

    expect((await publicList()).body.data.items.map((post: { id: string }) => post.id)).toContain(id);

    const dashboard = await request(app).get("/api/blog/posts").set(auth);
    const row = dashboard.body.data.items.find((post: { id: string }) => post.id === id);
    expect(row.status).toBe("published");
    expect((await BlogPost.findByPk(id))!.status).toBe("published");
  });
});
