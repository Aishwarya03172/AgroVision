import { describe, it, expect, vi, beforeEach } from "vitest";
import { AppError } from "../../src/utils/app-error";

describe("AppError", () => {
  it("stores status, message, and optional code", () => {
    const err = new AppError(404, "Not found", "NOT_FOUND");
    expect(err.statusCode).toBe(404);
    expect(err.message).toBe("Not found");
    expect(err.code).toBe("NOT_FOUND");
    expect(err.name).toBe("AppError");
  });
});
