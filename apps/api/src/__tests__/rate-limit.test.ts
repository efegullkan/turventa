import { describe, expect, it } from "vitest";
import express from "express";
import request from "supertest";
import { createPublicBookingRateLimiter } from "../middleware/rate-limit";

/**
 * The public booking route's production rate limiter is configured with a
 * high ceiling under NODE_ENV=test (see middleware/rate-limit.ts) so the
 * functional test suite in public-bookings.test.ts — which fires many
 * requests at that same route — doesn't trip it. This file verifies the
 * limiter's actual throttling behavior in isolation, against a small app
 * using the same factory with a deliberately low limit.
 */
describe("public booking rate limiter", () => {
  it("12. returns 429 once a client exceeds the configured limit", async () => {
    const app = express();
    app.use(express.json());
    app.post("/test-route", createPublicBookingRateLimiter({ limit: 3 }), (_req, res) => {
      res.status(200).json({ success: true, data: {} });
    });

    const statuses: number[] = [];
    for (let i = 0; i < 5; i += 1) {
      const res = await request(app).post("/test-route").send({});
      statuses.push(res.status);
    }

    expect(statuses.slice(0, 3)).toEqual([200, 200, 200]);
    expect(statuses.slice(3)).toEqual([429, 429]);
  });
});
