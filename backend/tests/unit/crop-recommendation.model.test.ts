import { describe, expect, it } from "vitest";
import { buildHeuristicCropRecommendation } from "../../src/ai/crop-recommendation.model";

describe("crop recommendation heuristic", () => {
  it("recommends rotation crops for Green Valley Farm (KHARIF Rice on LOAMY)", () => {
    const result = buildHeuristicCropRecommendation({
      location: "Visakhapatnam",
      soilType: "LOAMY",
      areaAcres: 5,
      season: "KHARIF",
      currentCropName: "Rice",
      previousCrops: ["Rice"],
      weather: {
        temperatureC: 31,
        humidity: 68,
        rainfallMm: 3,
        condition: "Partly cloudy",
      },
    });

    expect(result.recommendedCrops.length).toBeGreaterThanOrEqual(3);
    expect(result.recommendation).toMatch(/Visakhapatnam|LOAMY|KHARIF|Rice/i);
    for (const crop of result.recommendedCrops) {
      expect(crop.cropName).toBeTruthy();
      expect(crop.confidence).toBeGreaterThanOrEqual(0);
      expect(crop.confidence).toBeLessThanOrEqual(100);
      expect(crop.reason.length).toBeGreaterThan(10);
    }
    // Prefer rotation: Rice should not be the top pick while it is current.
    expect(result.recommendedCrops[0]!.cropName.toLowerCase()).not.toBe("rice");
  });

  it("favors RABI cereals in cooler season context", () => {
    const result = buildHeuristicCropRecommendation({
      location: "Visakhapatnam",
      soilType: "LOAMY",
      areaAcres: 5,
      season: "RABI",
      currentCropName: null,
      previousCrops: ["Rice"],
      weather: null,
    });

    const names = result.recommendedCrops.map((c) => c.cropName.toLowerCase());
    expect(names.some((n) => n.includes("wheat") || n.includes("mustard"))).toBe(
      true
    );
  });
});
