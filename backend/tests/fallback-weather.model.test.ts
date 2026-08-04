import { describe, expect, it } from "vitest";
import {
  buildFallbackCurrent,
  buildFallbackForecast,
  resolveFarmCoordinates,
} from "../src/weather/fallback-weather.model";

describe("fallback weather model", () => {
  it("resolves Visakhapatnam coordinates from location", () => {
    const coords = resolveFarmCoordinates({
      location: "Visakhapatnam",
      latitude: null,
      longitude: null,
    });
    expect(coords.latitude).toBe(17.6868);
    expect(coords.longitude).toBe(83.2185);
    expect(coords.resolvedFrom).toBe("location");
  });

  it("prefers explicit farm coordinates", () => {
    const coords = resolveFarmCoordinates({
      latitude: 17.6868,
      longitude: 83.2185,
      location: "Somewhere else",
    });
    expect(coords.resolvedFrom).toBe("farm");
  });

  it("builds current weather with required fields", () => {
    const current = buildFallbackCurrent({
      farmId: "farm-1",
      farmName: "Green Valley",
      location: "Visakhapatnam",
      latitude: 17.6868,
      longitude: 83.2185,
    });
    expect(current.temperatureC).toBeTypeOf("number");
    expect(current.humidity).toBeGreaterThan(0);
    expect(current.rainfallMm).toBeGreaterThanOrEqual(0);
    expect(current.condition.length).toBeGreaterThan(0);
    expect(current.source).toBe("AI climate estimate");
  });

  it("builds a 7-day forecast", () => {
    const forecast = buildFallbackForecast({
      latitude: 17.6868,
      longitude: 83.2185,
      days: 7,
    });
    expect(forecast).toHaveLength(7);
    expect(forecast[0].date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
