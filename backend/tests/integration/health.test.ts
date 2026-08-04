import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../../src/app";
import type { Express } from "express";

describe("health & ready", () => {
  let app: Express;

  beforeAll(() => {
    app = createApp();
  });

  it("GET /health returns production health payload", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.service).toBe("agrovision-api");
    expect(res.body.environment).toBe("test");
    expect(typeof res.body.timestamp).toBe("string");
    expect(() => new Date(res.body.timestamp)).not.toThrow();
    expect(Number.isNaN(Date.parse(res.body.timestamp))).toBe(false);
  });

  it("GET /api/health returns liveness payload", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("ok");
    expect(res.body.data.version).toBeTruthy();
    expect(typeof res.body.data.uptimeSeconds).toBe("number");
  });

  it("GET /api/v1/health mirrors liveness", async () => {
    const res = await request(app).get("/api/v1/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it("GET /api/ready reports dependency checks", async () => {
    const res = await request(app).get("/api/ready");
    expect([200, 503]).toContain(res.status);
    expect(res.body.data.checks.database).toBeDefined();
    expect(res.body.data.checks.redis).toBeDefined();
  });
});

describe("auth rate limiting", () => {
  let app: Express;

  beforeAll(() => {
    // Lower limits via env would need process restart; instead hammer with
    // many requests against auth and assert 429 eventually when max is low.
    // In test NODE_ENV we use memory store with RATE_LIMIT_AUTH_MAX from env (20).
    app = createApp();
  });

  it("returns 429 after exceeding auth limiter", async () => {
    let saw429 = false;
    for (let i = 0; i < 25; i++) {
      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: "nobody@example.com", password: "WrongPass1" });
      if (res.status === 429) {
        saw429 = true;
        expect(res.body.error.code).toBe("RATE_LIMIT_EXCEEDED");
        break;
      }
    }
    expect(saw429).toBe(true);
  }, 30_000);
});
