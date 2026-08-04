import { describe, it, expect, vi, beforeEach } from "vitest";

const redisMock = {
  status: "ready",
  get: vi.fn(),
  set: vi.fn(),
  del: vi.fn(),
  scan: vi.fn(),
  ping: vi.fn().mockResolvedValue("PONG"),
  connect: vi.fn(),
  on: vi.fn(),
};

vi.mock("../../src/config/redis", () => ({
  redis: redisMock,
}));

vi.mock("../../src/utils/logger", () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
    error: vi.fn(),
  },
}));

describe("cacheService", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    redisMock.status = "ready";
    redisMock.ping.mockResolvedValue("PONG");
  });

  it("returns null on MISS and logs", async () => {
    redisMock.get.mockResolvedValue(null);
    const { cacheService } = await import("../../src/cache/cache.service");
    const value = await cacheService.get("agrovision:test:key");
    expect(value).toBeNull();
    expect(redisMock.get).toHaveBeenCalledWith("agrovision:test:key");
  });

  it("returns deserialized value on HIT", async () => {
    redisMock.get.mockResolvedValue(JSON.stringify({ ok: true }));
    const { cacheService } = await import("../../src/cache/cache.service");
    const value = await cacheService.get<{ ok: boolean }>("agrovision:test:key");
    expect(value).toEqual({ ok: true });
  });

  it("sets value with TTL", async () => {
    redisMock.set.mockResolvedValue("OK");
    const { cacheService } = await import("../../src/cache/cache.service");
    const ok = await cacheService.set("agrovision:test:key", { a: 1 }, 300);
    expect(ok).toBe(true);
    expect(redisMock.set).toHaveBeenCalledWith(
      "agrovision:test:key",
      JSON.stringify({ a: 1 }),
      "EX",
      300
    );
  });

  it("deletes a key", async () => {
    redisMock.del.mockResolvedValue(1);
    const { cacheService } = await import("../../src/cache/cache.service");
    const removed = await cacheService.delete("agrovision:test:key");
    expect(removed).toBe(true);
  });

  it("clearPattern scans and deletes matching keys", async () => {
    redisMock.scan
      .mockResolvedValueOnce(["0", ["agrovision:analytics:dashboard:a"]])
      .mockResolvedValueOnce(["0", []]);
    // first call returns cursor 0 with keys — loop ends when cursor is 0 after processing
    redisMock.scan.mockReset();
    redisMock.scan.mockResolvedValue(["0", ["k1", "k2"]]);
    redisMock.del.mockResolvedValue(2);
    const { cacheService } = await import("../../src/cache/cache.service");
    const removed = await cacheService.clearPattern("agrovision:analytics:*");
    expect(removed).toBe(2);
    expect(redisMock.del).toHaveBeenCalledWith("k1", "k2");
  });

  it("invalidateAnalytics clears dashboard keys", async () => {
    redisMock.scan.mockResolvedValue(["0", ["agrovision:analytics:dashboard:x"]]);
    redisMock.del.mockResolvedValue(1);
    const { cacheService } = await import("../../src/cache/cache.service");
    await cacheService.invalidateAnalytics();
    expect(redisMock.scan).toHaveBeenCalled();
  });

  it("returns null when Redis ping fails", async () => {
    redisMock.ping.mockRejectedValue(new Error("down"));
    redisMock.status = "ready";
    const { cacheService } = await import("../../src/cache/cache.service");
    // Force re-check by making ready null via failed ping path
    const value = await cacheService.get("k");
    // After ping fail, redisReady=false; subsequent get short-circuits
    expect(value).toBeNull();
  });
});
