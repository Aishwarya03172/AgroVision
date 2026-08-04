import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

vi.mock("../../src/config/env", () => ({
  env: {
    JWT_ACCESS_SECRET: "test-jwt-secret-min-32-characters-long",
    NODE_ENV: "test",
  },
}));

import { authenticate } from "../../src/middleware/authenticate";
import { authorize } from "../../src/middleware/authorize";
import { AppError } from "../../src/utils/app-error";

function mockRes() {
  return {} as Response;
}

describe("authenticate", () => {
  it("rejects missing bearer token", () => {
    const req = { headers: {} } as Request;
    const next = vi.fn();
    authenticate(req, mockRes(), next);
    expect(next).toHaveBeenCalledWith(expect.any(AppError));
    const err = next.mock.calls[0][0] as AppError;
    expect(err.statusCode).toBe(401);
  });

  it("accepts a valid access token", () => {
    const token = jwt.sign(
      { sub: "user-1", email: "a@b.com", role: "FARMER" },
      "test-jwt-secret-min-32-characters-long",
      { expiresIn: "15m" }
    );
    const req = {
      headers: { authorization: `Bearer ${token}` },
    } as Request;
    const next = vi.fn();
    authenticate(req, mockRes(), next);
    expect(next).toHaveBeenCalledWith();
    expect(req.user).toEqual({
      id: "user-1",
      email: "a@b.com",
      role: "FARMER",
    });
  });

  it("rejects expired/invalid tokens", () => {
    const req = {
      headers: { authorization: "Bearer not-a-token" },
    } as Request;
    const next = vi.fn();
    authenticate(req, mockRes(), next);
    expect(next).toHaveBeenCalledWith(expect.any(AppError));
  });
});

describe("authorize (RBAC)", () => {
  it("allows matching roles", () => {
    const req = { user: { id: "1", email: "a@b.com", role: "ADMIN" } } as Request;
    const next = vi.fn();
    authorize("ADMIN", "FARMER")(req, mockRes(), next);
    expect(next).toHaveBeenCalledWith();
  });

  it("blocks non-matching roles", () => {
    const req = { user: { id: "1", email: "a@b.com", role: "VIEWER" } } as Request;
    const next = vi.fn();
    authorize("ADMIN")(req, mockRes(), next);
    expect(next).toHaveBeenCalledWith(expect.any(AppError));
    expect((next.mock.calls[0][0] as AppError).statusCode).toBe(403);
  });
});
