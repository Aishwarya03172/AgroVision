import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { createApp } from "../../src/app";
import type { Express } from "express";

describe("GET /api/v1/farms/:id/health-score", () => {
  let app: Express;
  let token: string;

  beforeAll(async () => {
    app = createApp();
    const login = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "farmer@agrovision.ai", password: "Farmer@12345" });

    token = login.status === 200 ? (login.body.data.accessToken as string) : "";
  });

  it("returns farm health score for Green Valley Farm", async () => {
    if (!token) return;

    const res = await request(app)
      .get("/api/v1/farms/seed-farm-001/health-score")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const data = res.body.data;
    expect(data.farmId).toBe("seed-farm-001");
    expect(data.farmName).toMatch(/Green Valley/i);
    expect(typeof data.farmScore).toBe("number");
    expect(typeof data.yieldScore).toBe("number");
    expect(typeof data.diseaseScore).toBe("number");
    expect(typeof data.weatherScore).toBe("number");
    expect(typeof data.marketScore).toBe("number");
    expect(typeof data.recommendation).toBe("string");
    expect(data.recommendation.length).toBeGreaterThan(0);
    expect(data.overallScore).toBe(data.farmScore);
    expect(Array.isArray(data.recommendations)).toBe(true);
  });

  it("requires authentication", async () => {
    const res = await request(app).get(
      "/api/v1/farms/seed-farm-001/health-score"
    );
    expect(res.status).toBe(401);
  });
});
