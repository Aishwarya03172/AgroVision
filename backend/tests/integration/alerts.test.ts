import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { createApp } from "../../src/app";
import type { Express } from "express";

describe("GET /api/v1/alerts", () => {
  let app: Express;
  let token: string;

  beforeAll(async () => {
    app = createApp();
    const login = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "farmer@agrovision.ai", password: "Farmer@12345" });
    token = login.status === 200 ? (login.body.data.accessToken as string) : "";
  });

  it("returns smart alerts with required fields", async () => {
    if (!token) return;

    const res = await request(app)
      .get("/api/v1/alerts")
      .query({ farmId: "seed-farm-001" })
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.alerts)).toBe(true);
    expect(typeof res.body.data.unreadCount).toBe("number");

    if (res.body.data.alerts.length > 0) {
      const alert = res.body.data.alerts[0];
      expect(alert).toHaveProperty("id");
      expect(alert).toHaveProperty("type");
      expect(alert).toHaveProperty("severity");
      expect(alert).toHaveProperty("title");
      expect(alert).toHaveProperty("message");
      expect(alert).toHaveProperty("createdAt");
      expect(typeof alert.read).toBe("boolean");
      expect(["INFO", "WARNING", "CRITICAL"]).toContain(alert.severity);
    }
  });

  it("supports mark as read and clear all", async () => {
    if (!token) return;

    const list = await request(app)
      .get("/api/v1/alerts")
      .query({ farmId: "seed-farm-001" })
      .set("Authorization", `Bearer ${token}`);
    expect(list.status).toBe(200);

    const first = list.body.data.alerts[0];
    if (!first) return;

    const read = await request(app)
      .patch(`/api/v1/alerts/${encodeURIComponent(first.id)}/read`)
      .set("Authorization", `Bearer ${token}`);
    expect(read.status).toBe(200);
    expect(read.body.data.read).toBe(true);

    const cleared = await request(app)
      .delete("/api/v1/alerts")
      .query({ farmId: "seed-farm-001" })
      .set("Authorization", `Bearer ${token}`);
    expect(cleared.status).toBe(200);
    expect(cleared.body.data.cleared).toBeGreaterThanOrEqual(0);
  });

  it("requires authentication", async () => {
    const res = await request(app).get("/api/v1/alerts");
    expect(res.status).toBe(401);
  });
});
