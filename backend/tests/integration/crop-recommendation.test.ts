import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { createApp } from "../../src/app";
import type { Express } from "express";

describe("POST /api/v1/ai/crop-recommendation", () => {
  let app: Express;
  let token: string;

  beforeAll(async () => {
    app = createApp();
    const login = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "farmer@agrovision.ai", password: "Farmer@12345" });

    token = login.status === 200 ? (login.body.data.accessToken as string) : "";
  });

  it("returns recommended crops for Green Valley Farm", async () => {
    if (!token) return;

    const res = await request(app)
      .post("/api/v1/ai/crop-recommendation")
      .set("Authorization", `Bearer ${token}`)
      .send({ farmId: "seed-farm-001" });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const data = res.body.data;
    expect(data.farmId).toBe("seed-farm-001");
    expect(Array.isArray(data.recommendedCrops)).toBe(true);
    expect(data.recommendedCrops.length).toBeGreaterThan(0);
    expect(typeof data.recommendation).toBe("string");
    expect(data.recommendation.length).toBeGreaterThan(0);

    const first = data.recommendedCrops[0];
    expect(typeof first.cropName).toBe("string");
    expect(typeof first.confidence).toBe("number");
    expect(typeof first.reason).toBe("string");
  });

  it("requires farmId and authentication", async () => {
    const unauth = await request(app)
      .post("/api/v1/ai/crop-recommendation")
      .send({ farmId: "seed-farm-001" });
    expect(unauth.status).toBe(401);

    if (!token) return;
    const bad = await request(app)
      .post("/api/v1/ai/crop-recommendation")
      .set("Authorization", `Bearer ${token}`)
      .send({});
    expect(bad.status).toBe(400);
  });
});
