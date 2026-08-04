import { describe, expect, it } from "vitest";
import { generateAlertDrafts } from "../../src/alerts/alert.generator";

describe("alert generator", () => {
  it("builds alerts for Green Valley Farm modules", () => {
    const drafts = generateAlertDrafts({
      farmId: "seed-farm-001",
      farmName: "Green Valley Farm",
      location: "Visakhapatnam",
      soilType: "LOAMY",
      areaAcres: 5,
      season: "KHARIF",
      currentCropName: "Rice",
      previousCropNames: ["Rice"],
      cropStatuses: ["GROWING"],
      weather: {
        temperatureC: 31,
        humidity: 70,
        rainfallMm: 2,
        condition: "Partly cloudy",
        rainProbability: 75,
      },
      market: {
        cropName: "Rice",
        trend: "UP",
        changePct: 4.2,
      },
      diseases: [],
      health: {
        farmScore: 82,
        recommendation: "Farm conditions look stable.",
      },
    });

    const types = new Set(drafts.map((d) => d.type));
    expect(types.has("CROP_RECOMMENDATION")).toBe(true);
    expect(types.has("HEALTH")).toBe(true);
    expect(types.has("YIELD")).toBe(true);
    expect(types.has("WEATHER")).toBe(true);
    expect(types.has("MARKET")).toBe(true);

    for (const draft of drafts) {
      expect(["INFO", "WARNING", "CRITICAL"]).toContain(draft.severity);
      expect(draft.id).toBeTruthy();
      expect(draft.title).toBeTruthy();
      expect(draft.message).toBeTruthy();
      expect(draft.createdAt).toBeTruthy();
    }
  });

  it("raises CRITICAL weather and disease alerts", () => {
    const drafts = generateAlertDrafts({
      farmId: "f1",
      farmName: "Test Farm",
      location: "Visakhapatnam",
      soilType: "LOAMY",
      areaAcres: 5,
      season: "KHARIF",
      currentCropName: "Rice",
      previousCropNames: [],
      cropStatuses: ["GROWING"],
      weather: {
        temperatureC: 29,
        humidity: 90,
        rainfallMm: 55,
        condition: "Extreme storm",
      },
      market: { cropName: "Rice", trend: "DOWN", changePct: -8 },
      diseases: [
        {
          id: "d1",
          diseaseName: "Blast",
          confidence: 92,
          cropName: "Rice",
          createdAt: new Date().toISOString(),
        },
      ],
      health: { farmScore: 40, recommendation: "Urgent attention needed." },
    });

    expect(drafts.some((d) => d.type === "WEATHER" && d.severity === "CRITICAL")).toBe(
      true
    );
    expect(drafts.some((d) => d.type === "DISEASE" && d.severity === "CRITICAL")).toBe(
      true
    );
    expect(drafts.some((d) => d.type === "HEALTH" && d.severity === "CRITICAL")).toBe(
      true
    );
    expect(drafts.some((d) => d.type === "MARKET" && d.severity === "CRITICAL")).toBe(
      true
    );
  });
});
