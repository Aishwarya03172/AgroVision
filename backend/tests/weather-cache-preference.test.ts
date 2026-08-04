import { describe, expect, it } from "vitest";
import { CACHE_TTL } from "../src/cache/cache.service";
import { weatherMemoryCache } from "../src/weather/weather-memory-cache";

describe("weather cache preference", () => {
  it("uses a short TTL for fallback recovery", () => {
    expect(CACHE_TTL.WEATHER_FALLBACK).toBeLessThan(CACHE_TTL.WEATHER_CURRENT);
    expect(CACHE_TTL.WEATHER_FALLBACK).toBeLessThanOrEqual(60);
  });

  it("memory cache can drop weather keys", () => {
    const key = "agrovision:weather:current:test-farm";
    weatherMemoryCache.set(
      key,
      { source: "AI climate estimate", temperatureC: 30 },
      600
    );
    expect(weatherMemoryCache.get(key)).toBeTruthy();
    weatherMemoryCache.clearMatching((k) => k.includes(":weather:"));
    expect(weatherMemoryCache.get(key)).toBeNull();
  });
});
