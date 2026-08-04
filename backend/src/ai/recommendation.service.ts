import { z } from "zod";
import { prisma } from "../config/database";
import { AppError } from "../utils/app-error";
import type { AuthUser } from "../types/auth";
import { weatherService } from "../weather/weather.service";
import { geminiService } from "./gemini.service";
import { cacheService } from "../cache/cache.service";

const cropRecommendationSchema = z.object({
  cropName: z.string(),
  suitabilityScore: z.number().min(0).max(100),
  whyRecommended: z.string(),
  expectedYield: z.string(),
  waterRequirement: z.string(),
  fertilizerSuggestion: z.string(),
  riskLevel: z.enum(["LOW", "MEDIUM", "HIGH"]),
  estimatedProfit: z.string(),
});

const recommendationPayloadSchema = z.object({
  season: z.string(),
  summary: z.string().optional(),
  crops: z.array(cropRecommendationSchema).min(5).max(5),
});

export type CropRecommendationItem = z.infer<typeof cropRecommendationSchema>;
export type RecommendationPayload = z.infer<typeof recommendationPayloadSchema>;

/** India agronomic seasons by month (1-12). */
export function detectSeason(date = new Date()): "KHARIF" | "RABI" | "ZAID" {
  const month = date.getMonth() + 1;
  if (month >= 6 && month <= 10) return "KHARIF";
  if (month === 11 || month === 12 || month <= 3) return "RABI";
  return "ZAID";
}

function buildPrompt(input: {
  farmName: string;
  location: string;
  soilType: string;
  areaAcres: number;
  latitude: number | null;
  longitude: number | null;
  season: string;
  weather: {
    temperatureC: number;
    humidity: number;
    rainfallMm: number;
    rainProbability: number | null;
    condition: string;
    windSpeedMs: number;
  };
}) {
  return `You are an expert Indian agronomist advising a farmer.

Return ONLY valid JSON matching this schema:
{
  "season": "KHARIF|RABI|ZAID",
  "summary": "short overview",
  "crops": [
    {
      "cropName": "string",
      "suitabilityScore": 0-100,
      "whyRecommended": "string",
      "expectedYield": "string with units",
      "waterRequirement": "string",
      "fertilizerSuggestion": "string",
      "riskLevel": "LOW|MEDIUM|HIGH",
      "estimatedProfit": "string in INR"
    }
  ]
}

Provide exactly 5 crops, ranked best to least suitable.

Farm context:
- Farm name: ${input.farmName}
- Location: ${input.location}
- Soil type: ${input.soilType}
- Area: ${input.areaAcres} acres
- Coordinates: ${input.latitude ?? "n/a"}, ${input.longitude ?? "n/a"}
- Current agronomic season: ${input.season}

Current weather:
- Temperature: ${input.weather.temperatureC}°C
- Humidity: ${input.weather.humidity}%
- Rainfall: ${input.weather.rainfallMm} mm
- Rain probability: ${input.weather.rainProbability ?? "n/a"}%
- Condition: ${input.weather.condition}
- Wind: ${input.weather.windSpeedMs} m/s

Rules:
- Prefer crops suited to this soil, season, and weather in India.
- Be practical for small/medium farms.
- Suitability scores must be realistic and distinct.
- Do not include markdown or commentary outside JSON.`;
}

async function assertFarmAccess(farmId: string, user: AuthUser) {
  const farm = await prisma.farm.findUnique({ where: { id: farmId } });
  if (!farm) throw new AppError(404, "Farm not found");
  if (user.role !== "ADMIN" && farm.ownerId !== user.id) {
    throw new AppError(403, "Access denied");
  }
  return farm;
}

export const recommendationService = {
  async recommend(farmId: string, user: AuthUser) {
    const farm = await assertFarmAccess(farmId, user);
    const season = detectSeason();

    if (farm.latitude == null || farm.longitude == null) {
      throw new AppError(
        400,
        "Farm is missing latitude/longitude. Update coordinates before requesting AI recommendations."
      );
    }

    const weather = await weatherService.getCurrent(farmId, user);

    const prompt = buildPrompt({
      farmName: farm.name,
      location: farm.location,
      soilType: farm.soilType,
      areaAcres: farm.areaAcres,
      latitude: farm.latitude,
      longitude: farm.longitude,
      season,
      weather: {
        temperatureC: weather.temperatureC,
        humidity: weather.humidity,
        rainfallMm: weather.rainfallMm,
        rainProbability: weather.rainProbability,
        condition: weather.condition,
        windSpeedMs: weather.windSpeedMs,
      },
    });

    const raw = await geminiService.generateJson<RecommendationPayload>(prompt);
    const parsed = recommendationPayloadSchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError(
        502,
        `Gemini recommendation JSON was invalid: ${parsed.error.errors
          .map((e) => e.message)
          .join(", ")}`
      );
    }

    // Ensure exactly top 5 (pad not needed if schema enforces 1-5; take first 5)
    const crops = parsed.data.crops
      .slice(0, 5)
      .sort((a, b) => b.suitabilityScore - a.suitabilityScore);

    const responsePayload = {
      season: parsed.data.season || season,
      summary: parsed.data.summary ?? "",
      crops,
      farm: {
        id: farm.id,
        name: farm.name,
        location: farm.location,
        soilType: farm.soilType,
        areaAcres: farm.areaAcres,
      },
      weather: {
        temperatureC: weather.temperatureC,
        humidity: weather.humidity,
        rainfallMm: weather.rainfallMm,
        rainProbability: weather.rainProbability,
        condition: weather.condition,
        windSpeedMs: weather.windSpeedMs,
        recordedAt: weather.recordedAt,
      },
      generatedAt: new Date().toISOString(),
    };

    const saved = await prisma.recommendation.create({
      data: {
        farmId: farm.id,
        farmerId: user.id,
        prompt,
        response: responsePayload,
        season,
      },
      include: {
        farm: {
          select: { id: true, name: true, location: true, soilType: true, areaAcres: true },
        },
      },
    });

    await cacheService.invalidateAnalytics();
    return saved;
  },

  async list(user: AuthUser, farmId?: string) {
    return prisma.recommendation.findMany({
      where: {
        ...(farmId ? { farmId } : {}),
        ...(user.role === "ADMIN" ? {} : { farmerId: user.id }),
      },
      select: {
        id: true,
        farmId: true,
        farmerId: true,
        prompt: true,
        response: true,
        season: true,
        createdAt: true,
        farm: {
          select: {
            id: true,
            name: true,
            location: true,
            soilType: true,
            areaAcres: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  },

  async remove(id: string, user: AuthUser) {
    const existing = await prisma.recommendation.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, "Recommendation not found");
    if (user.role !== "ADMIN" && existing.farmerId !== user.id) {
      throw new AppError(403, "Access denied");
    }
    await prisma.recommendation.delete({ where: { id } });
    await cacheService.invalidateAnalytics();
  },
};
