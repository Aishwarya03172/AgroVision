export type CropRecommendationCrop = {
  cropName: string;
  confidence: number;
  reason: string;
};

export type CropRecommendationResult = {
  recommendedCrops: CropRecommendationCrop[];
  recommendation: string;
};

export type CropRecommendationContext = {
  location: string;
  soilType: string;
  areaAcres: number;
  season: "KHARIF" | "RABI" | "ZAID" | string;
  currentCropName?: string | null;
  previousCrops: string[];
  weather?: {
    temperatureC: number;
    humidity: number;
    rainfallMm: number;
    condition: string;
  } | null;
};

function clamp(n: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(n)));
}

type Candidate = {
  cropName: string;
  seasons: Array<"KHARIF" | "RABI" | "ZAID">;
  soils: string[];
  base: number;
  reason: (ctx: CropRecommendationContext) => string;
};

const CANDIDATES: Candidate[] = [
  {
    cropName: "Maize",
    seasons: ["KHARIF", "RABI"],
    soils: ["LOAMY", "ALLUVIAL", "BLACK", "RED"],
    base: 86,
    reason: (ctx) =>
      `Performs well on ${ctx.soilType.toLowerCase()} soils in ${ctx.location} during ${ctx.season}, with reliable grain demand.`,
  },
  {
    cropName: "Black Gram",
    seasons: ["KHARIF", "RABI"],
    soils: ["LOAMY", "ALLUVIAL", "RED", "BLACK"],
    base: 84,
    reason: (ctx) =>
      `Short-duration pulse suited to ${ctx.season} in ${ctx.location}; improves soil nitrogen after cereals.`,
  },
  {
    cropName: "Groundnut",
    seasons: ["KHARIF", "RABI"],
    soils: ["LOAMY", "SANDY", "RED", "ALLUVIAL"],
    base: 82,
    reason: (ctx) =>
      `Matches ${ctx.soilType} texture and ${ctx.areaAcres}-acre scale; good oilseed option for coastal Andhra climates.`,
  },
  {
    cropName: "Cotton",
    seasons: ["KHARIF"],
    soils: ["BLACK", "LOAMY", "ALLUVIAL", "RED"],
    base: 78,
    reason: () =>
      "KHARIF cash crop with strong market linkage when rainfall is moderate and drainage is adequate.",
  },
  {
    cropName: "Chili",
    seasons: ["KHARIF", "RABI"],
    soils: ["LOAMY", "RED", "BLACK", "ALLUVIAL"],
    base: 80,
    reason: (ctx) =>
      `High-value spice crop suited to ${ctx.location}; thrives when humidity stays moderate.`,
  },
  {
    cropName: "Sesame",
    seasons: ["KHARIF", "ZAID"],
    soils: ["LOAMY", "SANDY", "RED", "ALLUVIAL"],
    base: 76,
    reason: () =>
      "Low water requirement oilseed that fits rotation after rice and tolerates warm spells.",
  },
  {
    cropName: "Wheat",
    seasons: ["RABI"],
    soils: ["LOAMY", "ALLUVIAL", "BLACK", "CLAYEY"],
    base: 85,
    reason: (ctx) =>
      `RABI staple for ${ctx.soilType.toLowerCase()} soils with cooler temperatures and residual moisture.`,
  },
  {
    cropName: "Mustard",
    seasons: ["RABI"],
    soils: ["LOAMY", "ALLUVIAL", "SANDY", "BLACK"],
    base: 81,
    reason: () =>
      "Quick RABI oilseed with good returns and lower irrigation demand than many cereals.",
  },
  {
    cropName: "Green Gram",
    seasons: ["KHARIF", "ZAID", "RABI"],
    soils: ["LOAMY", "SANDY", "RED", "ALLUVIAL"],
    base: 79,
    reason: () =>
      "Flexible pulse for catch cropping and soil health between main cereal seasons.",
  },
  {
    cropName: "Vegetables (Okra)",
    seasons: ["KHARIF", "ZAID", "RABI"],
    soils: ["LOAMY", "ALLUVIAL", "RED", "BLACK"],
    base: 77,
    reason: (ctx) =>
      `Short-cycle vegetable suited to ${ctx.areaAcres}-acre diversified planting near urban markets.`,
  },
];

function seasonKey(season: string): "KHARIF" | "RABI" | "ZAID" | "OTHER" {
  const s = season.toUpperCase();
  if (s === "KHARIF" || s === "RABI" || s === "ZAID") return s;
  return "OTHER";
}

/**
 * Deterministic agronomic fallback when Gemini is unavailable.
 */
export function buildHeuristicCropRecommendation(
  ctx: CropRecommendationContext
): CropRecommendationResult {
  const season = seasonKey(ctx.season);
  const soil = ctx.soilType.toUpperCase();
  const current = (ctx.currentCropName ?? "").trim().toLowerCase();
  const history = new Set(
    ctx.previousCrops.map((c) => c.trim().toLowerCase()).filter(Boolean)
  );

  const scored = CANDIDATES.map((candidate) => {
    let confidence = candidate.base;
    const name = candidate.cropName.toLowerCase();

    if (season !== "OTHER" && candidate.seasons.includes(season)) confidence += 8;
    else if (season !== "OTHER") confidence -= 25;

    if (candidate.soils.includes(soil)) confidence += 6;
    else confidence -= 8;

    // Prefer rotation away from the current crop.
    if (current && name.includes(current)) confidence -= 30;
    if (history.has(name) || [...history].some((h) => name.includes(h))) {
      confidence -= 8;
    }

    if (ctx.weather) {
      if (ctx.weather.rainfallMm > 25 && /sesame|groundnut|mustard/i.test(name)) {
        confidence -= 6;
      }
      if (ctx.weather.humidity > 80 && /cotton|chili/i.test(name)) {
        confidence -= 4;
      }
      if (
        ctx.weather.temperatureC >= 24 &&
        ctx.weather.temperatureC <= 34 &&
        /maize|black gram|groundnut|chili/i.test(name)
      ) {
        confidence += 3;
      }
    }

    if (ctx.areaAcres > 0 && ctx.areaAcres <= 10 && /cotton/i.test(name)) {
      confidence -= 3;
    }

    return {
      cropName: candidate.cropName,
      confidence: clamp(confidence),
      reason: candidate.reason(ctx),
    };
  })
    .filter((c) => c.confidence >= 45)
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 5);

  const recommendedCrops =
    scored.length > 0
      ? scored
      : [
          {
            cropName: season === "RABI" ? "Wheat" : "Maize",
            confidence: 70,
            reason: `General ${ctx.season} option for ${ctx.soilType} soil in ${ctx.location}.`,
          },
        ];

  const top = recommendedCrops[0]!;
  const historyNote =
    ctx.previousCrops.length > 0
      ? ` Recent history includes ${ctx.previousCrops.slice(0, 3).join(", ")}.`
      : "";
  const currentNote = ctx.currentCropName
    ? ` Current crop is ${ctx.currentCropName}.`
    : "";

  const recommendation = `For ${ctx.location} on ${ctx.soilType} soil (${ctx.areaAcres} acres) in ${ctx.season},${currentNote}${historyNote} Prioritize ${top.cropName} (${top.confidence}% confidence), then diversify with ${recommendedCrops
    .slice(1, 3)
    .map((c) => c.cropName)
    .join(" and ") || "compatible rotation crops"}.`;

  return { recommendedCrops, recommendation };
}
