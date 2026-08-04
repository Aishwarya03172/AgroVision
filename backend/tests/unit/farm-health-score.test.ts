import { describe, expect, it } from "vitest";
import {
  computeFarmHealthScore,
  computeDiseaseScore,
  computeStatusScore,
  computeWeatherScore,
} from "../../src/predictions/farm-health-score";

describe("farm health score", () => {
  it("scores Green Valley Farm-like inputs with required response fields", () => {
    const result = computeFarmHealthScore({
      soilType: "LOAMY",
      areaAcres: 5,
      activeCropCount: 1,
      totalCropCount: 1,
      irrigationCount: 1,
      recentDiseaseCount: 0,
      cropStatuses: ["GROWING"],
      weather: {
        temperatureC: 30,
        humidity: 65,
        rainfallMm: 2,
        condition: "Partly cloudy",
      },
      yieldConfidence: 78,
      diseaseSeverity: "LOW",
      marketTrend: "UP",
      marketChangePct: 4,
      primaryCropName: "Rice",
    });

    expect(result.farmScore).toBeGreaterThanOrEqual(70);
    expect(result.farmScore).toBeLessThanOrEqual(100);
    expect(result.yieldScore).toBeGreaterThan(0);
    expect(result.diseaseScore).toBeGreaterThan(0);
    expect(result.weatherScore).toBeGreaterThan(0);
    expect(result.marketScore).toBeGreaterThan(0);
    expect(result.statusScore).toBeGreaterThan(0);
    expect(result.recommendation).toBeTruthy();
    expect(result.recommendations.length).toBeGreaterThan(0);
    expect(result.recommendation).toBe(result.recommendations[0]);
  });

  it("penalizes failed crops and recent disease detections", () => {
    const healthy = computeStatusScore({
      activeCropCount: 1,
      totalCropCount: 1,
      irrigationCount: 1,
      cropStatuses: ["GROWING"],
      areaAcres: 5,
    });
    const failed = computeStatusScore({
      activeCropCount: 0,
      totalCropCount: 1,
      irrigationCount: 0,
      cropStatuses: ["FAILED"],
      areaAcres: 5,
    });
    expect(failed).toBeLessThan(healthy);

    const disease = computeDiseaseScore({
      recentDiseaseCount: 2,
      diseaseSeverity: "HIGH",
    });
    expect(disease).toBeLessThan(70);
  });

  it("reduces weather score for extreme conditions", () => {
    const calm = computeWeatherScore({
      temperatureC: 28,
      humidity: 55,
      rainfallMm: 1,
      condition: "Clear",
    });
    const storm = computeWeatherScore({
      temperatureC: 28,
      humidity: 90,
      rainfallMm: 55,
      condition: "Extreme storm",
    });
    expect(storm).toBeLessThan(calm);
  });
});
