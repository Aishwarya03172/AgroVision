import { z } from "zod";
import { prisma } from "../config/database";
import { AppError } from "../utils/app-error";
import type { AuthUser } from "../types/auth";
import { geminiService } from "../ai/gemini.service";
import { weatherService } from "../weather/weather.service";
import { marketService } from "../market/market.service";

const farmCropBodySchema = z.object({
  farmId: z.string().min(1, "farmId is required"),
  cropId: z.string().min(1, "cropId is required"),
});

async function assertFarmCropAccess(
  farmId: string,
  cropId: string,
  user: AuthUser
) {
  const farm = await prisma.farm.findUnique({ where: { id: farmId } });
  if (!farm) throw new AppError(404, "Farm not found");
  if (user.role !== "ADMIN" && farm.ownerId !== user.id) {
    throw new AppError(403, "Access denied");
  }

  const crop = await prisma.crop.findUnique({ where: { id: cropId } });
  if (!crop) throw new AppError(404, "Crop not found");
  if (crop.farmId !== farmId) {
    throw new AppError(400, "Crop does not belong to the selected farm");
  }

  return { farm, crop };
}

async function getWeatherSafe(farmId: string, user: AuthUser) {
  try {
    return await weatherService.getCurrent(farmId, user);
  } catch {
    return null;
  }
}

const yieldSchema = z.object({
  expectedYield: z.coerce.number().positive(),
  yieldUnit: z.string().min(1),
  confidence: z.coerce.number().min(0).max(100),
  factors: z.array(z.string()).min(1),
});

const diseaseRiskSchema = z.object({
  disease: z.string().min(1),
  confidence: z.coerce.number().min(0).max(100),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  treatment: z.string().min(1),
  prevention: z.string().min(1),
});

function clamp(n: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function heuristicYield(input: {
  areaAcres: number;
  cropName: string;
  soilType: string;
  humidity?: number;
  rainfallMm?: number;
  temperatureC?: number;
}) {
  const baseByCrop: Record<string, number> = {
    wheat: 18,
    rice: 22,
    maize: 25,
    cotton: 8,
    soybean: 12,
  };
  const key = input.cropName.toLowerCase();
  let base = 15;
  for (const [name, value] of Object.entries(baseByCrop)) {
    if (key.includes(name)) {
      base = value;
      break;
    }
  }

  let modifier = 1;
  if (input.soilType === "ALLUVIAL" || input.soilType === "LOAMY") modifier += 0.08;
  if (input.soilType === "SANDY") modifier -= 0.05;
  if (input.humidity != null && input.humidity > 85) modifier -= 0.05;
  if (input.rainfallMm != null && input.rainfallMm > 20) modifier -= 0.03;
  if (input.temperatureC != null && input.temperatureC >= 18 && input.temperatureC <= 32) {
    modifier += 0.05;
  }

  const expectedYield = Number((base * modifier).toFixed(2));
  return {
    expectedYield,
    yieldUnit: "quintals/acre",
    confidence: clamp(62 + modifier * 20),
    factors: [
      `Crop baseline for ${input.cropName}`,
      `Soil type: ${input.soilType}`,
      `Farm size: ${input.areaAcres} acres`,
      input.temperatureC != null
        ? `Temperature: ${input.temperatureC}°C`
        : "Weather unavailable — used agronomic defaults",
      input.humidity != null
        ? `Humidity: ${input.humidity}%`
        : "Humidity not available",
    ],
  };
}

function heuristicDiseaseRisk(input: {
  cropName: string;
  humidity?: number;
  rainfallMm?: number;
  condition?: string;
}) {
  const humidity = input.humidity ?? 55;
  const rain = input.rainfallMm ?? 0;
  let severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" = "LOW";
  let score = 25;
  if (humidity >= 80 || rain >= 15) {
    severity = "HIGH";
    score = 78;
  } else if (humidity >= 65 || rain >= 5) {
    severity = "MEDIUM";
    score = 55;
  }
  if (/rain|storm|thunder/i.test(input.condition ?? "")) {
    severity = severity === "LOW" ? "MEDIUM" : severity === "MEDIUM" ? "HIGH" : "CRITICAL";
    score = clamp(score + 10);
  }

  return {
    disease:
      severity === "LOW"
        ? "Low fungal/pest pressure"
        : `${input.cropName} foliar disease risk`,
    confidence: score,
    severity,
    treatment:
      severity === "LOW"
        ? "Continue routine monitoring; no urgent treatment needed."
        : "Scout fields daily; apply recommended organic spray first, then targeted fungicide if symptoms appear.",
    prevention:
      "Improve airflow, avoid waterlogging, rotate crops, and remove infected plant debris.",
  };
}

export const predictionService = {
  async predictYield(body: unknown, user: AuthUser) {
    const parsed = farmCropBodySchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        400,
        parsed.error.errors.map((e) => e.message).join(", ")
      );
    }

    const { farm, crop } = await assertFarmCropAccess(
      parsed.data.farmId,
      parsed.data.cropId,
      user
    );
    const weather = await getWeatherSafe(farm.id, user);

    try {
      const raw = await geminiService.generateJson<unknown>(
        `You are an agronomist estimating yield for an Indian farm.
Return ONLY JSON:
{
  "expectedYield": number,
  "yieldUnit": "quintals/acre",
  "confidence": 0-100,
  "factors": ["string", "..."]
}

Farm: ${farm.name}, ${farm.location}
Soil: ${farm.soilType}
Area: ${farm.areaAcres} acres
Crop: ${crop.name} (${crop.season}, ${crop.status})
Planted: ${crop.plantingDate.toISOString().slice(0, 10)}
Weather: temp=${weather?.temperatureC ?? "n/a"}°C humidity=${weather?.humidity ?? "n/a"}% rain=${weather?.rainfallMm ?? "n/a"}mm condition=${weather?.condition ?? "n/a"}
Provide realistic expectedYield in quintals per acre and 3-6 concise factors.`
      );
      const result = yieldSchema.safeParse(raw);
      if (result.success) return result.data;
    } catch {
      // fallback below
    }

    return heuristicYield({
      areaAcres: farm.areaAcres,
      cropName: crop.name,
      soilType: farm.soilType,
      humidity: weather?.humidity,
      rainfallMm: weather?.rainfallMm,
      temperatureC: weather?.temperatureC,
    });
  },

  async predictDiseaseRisk(body: unknown, user: AuthUser) {
    const parsed = farmCropBodySchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        400,
        parsed.error.errors.map((e) => e.message).join(", ")
      );
    }

    const { farm, crop } = await assertFarmCropAccess(
      parsed.data.farmId,
      parsed.data.cropId,
      user
    );
    const weather = await getWeatherSafe(farm.id, user);

    try {
      const raw = await geminiService.generateJson<unknown>(
        `Estimate disease risk for this Indian crop without an image.
Return ONLY JSON:
{
  "disease": "most likely disease or Low risk label",
  "confidence": 0-100,
  "severity": "LOW|MEDIUM|HIGH|CRITICAL",
  "treatment": "practical treatment advice",
  "prevention": "prevention advice"
}

Crop: ${crop.name}
Farm: ${farm.name}, ${farm.location}
Soil: ${farm.soilType}
Weather: temp=${weather?.temperatureC ?? "n/a"} humidity=${weather?.humidity ?? "n/a"} rain=${weather?.rainfallMm ?? "n/a"} condition=${weather?.condition ?? "n/a"}`
      );
      const result = diseaseRiskSchema.safeParse(raw);
      if (result.success) return result.data;
    } catch {
      // fallback
    }

    return heuristicDiseaseRisk({
      cropName: crop.name,
      humidity: weather?.humidity,
      rainfallMm: weather?.rainfallMm,
      condition: weather?.condition,
    });
  },

  async predictMarketForecast(body: unknown, user: AuthUser) {
    const parsed = farmCropBodySchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        400,
        parsed.error.errors.map((e) => e.message).join(", ")
      );
    }

    const { farm, crop } = await assertFarmCropAccess(
      parsed.data.farmId,
      parsed.data.cropId,
      user
    );

    const prediction = await marketService.getPredictions({
      cropName: crop.name,
      farmId: parsed.data.farmId,
      user,
    });

    const currentPrice = prediction.currentAveragePrice;
    const change = prediction.changePct ?? 0;
    const forecastPrice = Number(
      (currentPrice * (1 + change / 100)).toFixed(2)
    );

    const trend =
      prediction.trend === "FLAT"
        ? "STABLE"
        : prediction.trend === "UP"
          ? "UP"
          : prediction.trend === "DOWN"
            ? "DOWN"
            : "STABLE";

    return {
      crop: prediction.cropName || crop.name,
      cropName: prediction.cropName || crop.name,
      location: prediction.location || farm.location || "India",
      currentPrice,
      forecastPrice,
      unit: prediction.unit || "INR/quintal",
      currency: prediction.currency || "INR",
      trend,
      confidence: prediction.advice.confidence,
      forecastPeriod: prediction.forecastPeriod || "30 days",
      recommendation: prediction.advice.summary,
      source: prediction.source,
      action: prediction.advice.action,
    };
  },

  async farmHealthScore(farmId: string, user: AuthUser) {
    const farm = await prisma.farm.findUnique({
      where: { id: farmId },
      include: {
        crops: { select: { id: true, name: true, status: true } },
        _count: { select: { crops: true, irrigations: true } },
      },
    });
    if (!farm) throw new AppError(404, "Farm not found");
    if (user.role !== "ADMIN" && farm.ownerId !== user.id) {
      throw new AppError(403, "Access denied");
    }

    const weather = await getWeatherSafe(farm.id, user);
    const activeCrops = farm.crops.filter(
      (c) => c.status === "PLANTED" || c.status === "GROWING"
    );
    const recentDiseases = await prisma.diseaseDetection.count({
      where: {
        farmId: farm.id,
        createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
      },
    });

    let weatherScore = 55;
    if (weather) {
      weatherScore = 70;
      if (weather.temperatureC >= 15 && weather.temperatureC <= 35) weatherScore += 10;
      if (weather.humidity >= 40 && weather.humidity <= 75) weatherScore += 10;
      if (weather.rainfallMm > 40) weatherScore -= 15;
      if (/storm|extreme/i.test(weather.condition)) weatherScore -= 10;
    }
    weatherScore = clamp(weatherScore);

    const diseaseScore = clamp(95 - recentDiseases * 18);

    let yieldScore = activeCrops.length === 0 ? 40 : 65;
    if (farm.soilType === "ALLUVIAL" || farm.soilType === "LOAMY") yieldScore += 15;
    if (farm.areaAcres > 0) yieldScore += 5;
    yieldScore = clamp(yieldScore);

    let marketScore = 60;
    const primaryCrop = activeCrops[0] ?? farm.crops[0];
    if (primaryCrop) {
      try {
        const history = await marketService.getHistory({
          cropName: primaryCrop.name,
          days: 30,
        });
        if (history.trend === "UP") marketScore = 80;
        else if (history.trend === "DOWN") marketScore = 45;
        else marketScore = 65;
        marketScore = clamp(marketScore + Math.min(10, Math.abs(history.changePct)));
      } catch {
        marketScore = 55;
      }
    }

    const overallScore = clamp(
      yieldScore * 0.3 +
        diseaseScore * 0.25 +
        weatherScore * 0.25 +
        marketScore * 0.2
    );

    const recommendations: string[] = [];
    if (activeCrops.length === 0) {
      recommendations.push("Register an active crop to improve yield and market scoring.");
    }
    if (diseaseScore < 70) {
      recommendations.push("Recent disease detections — increase scouting and preventive sprays.");
    }
    if (weatherScore < 60) {
      recommendations.push("Weather stress detected — adjust irrigation and protect young plants.");
    }
    if (marketScore < 55 && primaryCrop) {
      recommendations.push(
        `Market trend for ${primaryCrop.name} is weak — consider holding or staggered sales.`
      );
    }
    if (recommendations.length === 0) {
      recommendations.push("Farm conditions look stable — keep routine monitoring and soil health practices.");
    }

    return {
      farmId: farm.id,
      farmName: farm.name,
      overallScore,
      yieldScore,
      diseaseScore,
      weatherScore,
      marketScore,
      recommendations,
      generatedAt: new Date().toISOString(),
    };
  },
};
