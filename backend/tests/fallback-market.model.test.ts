import { describe, expect, it } from "vitest";
import {
  buildFallbackForecast,
  buildFallbackHistorySeries,
} from "../src/market/fallback-market.model";

describe("fallback market model", () => {
  it("returns a valid Rice forecast shape", () => {
    const result = buildFallbackForecast({
      cropName: "Rice",
      location: "Visakhapatnam",
    });

    expect(result.crop).toBe("Rice");
    expect(result.location).toBe("Visakhapatnam");
    expect(result.unit).toBe("INR/quintal");
    expect(result.source).toBe("AI historical estimate");
    expect(result.forecastPeriod).toBe("30 days");
    expect(result.currentPrice).toBeGreaterThan(0);
    expect(result.confidence).toBeGreaterThanOrEqual(60);
    expect(result.confidence).toBeLessThanOrEqual(100);
    expect(["UP", "DOWN", "STABLE"]).toContain(result.trend);
    expect(result.recommendation.length).toBeGreaterThan(0);
  });

  it("builds 30-day synthetic history", () => {
    const series = buildFallbackHistorySeries("Wheat", 30);
    expect(series).toHaveLength(30);
    expect(series.every((p) => p.source === "ai-historical-estimate")).toBe(
      true
    );
  });
});
