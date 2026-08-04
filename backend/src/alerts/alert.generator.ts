import { buildHeuristicCropRecommendation } from "../ai/crop-recommendation.model";
import type { AlertDraft, AlertSeverity } from "./alert.types";

export type AlertGeneratorInput = {
  farmId: string;
  farmName: string;
  location: string;
  soilType: string;
  areaAcres: number;
  season: string;
  currentCropName?: string | null;
  previousCropNames: string[];
  cropStatuses: string[];
  weather?: {
    temperatureC: number;
    humidity: number;
    rainfallMm: number;
    condition: string;
    rainProbability?: number | null;
    recordedAt?: string;
  } | null;
  market?: {
    cropName: string;
    trend: string;
    changePct: number;
    generatedAt?: string;
  } | null;
  diseases: Array<{
    id: string;
    diseaseName: string;
    confidence: number;
    cropName: string;
    createdAt: string;
  }>;
  health?: {
    farmScore: number;
    recommendation: string;
    generatedAt?: string;
  } | null;
  now?: Date;
};

function iso(date?: string | Date) {
  if (!date) return new Date().toISOString();
  return typeof date === "string" ? date : date.toISOString();
}

function weatherSeverity(condition: string, rainfallMm: number, temp: number): AlertSeverity | null {
  if (/storm|extreme|thunder|cyclone/i.test(condition) || rainfallMm >= 40) {
    return "CRITICAL";
  }
  if (rainfallMm >= 20 || temp >= 38 || temp <= 10 || /heavy rain|heat/i.test(condition)) {
    return "WARNING";
  }
  return null;
}

/**
 * Pure alert builder — unit-tested without DB/network.
 */
export function generateAlertDrafts(input: AlertGeneratorInput): AlertDraft[] {
  const now = input.now ?? new Date();
  const drafts: AlertDraft[] = [];
  const farmLabel = input.farmName || "Farm";

  // Weather
  if (input.weather) {
    const sev = weatherSeverity(
      input.weather.condition,
      input.weather.rainfallMm,
      input.weather.temperatureC
    );
    if (sev) {
      drafts.push({
        id: `weather-${input.farmId}-${sev.toLowerCase()}`,
        type: "WEATHER",
        severity: sev,
        title:
          sev === "CRITICAL"
            ? `Severe weather at ${farmLabel}`
            : `Weather watch · ${farmLabel}`,
        message: `${input.weather.condition} · ${input.weather.temperatureC.toFixed(0)}°C · rain ${input.weather.rainfallMm.toFixed(1)} mm in ${input.location}.`,
        createdAt: iso(input.weather.recordedAt ?? now),
      });
    } else if (input.weather.rainProbability != null && input.weather.rainProbability >= 70) {
      drafts.push({
        id: `weather-${input.farmId}-rain-chance`,
        type: "WEATHER",
        severity: "INFO",
        title: `High rain chance · ${farmLabel}`,
        message: `${input.weather.rainProbability}% rain probability — plan irrigation and field work accordingly.`,
        createdAt: iso(input.weather.recordedAt ?? now),
      });
    }
  }

  // Market forecast
  if (input.market) {
    const trend = input.market.trend.toUpperCase();
    if (trend === "DOWN") {
      drafts.push({
        id: `market-${input.farmId}-${input.market.cropName}-down`,
        type: "MARKET",
        severity: Math.abs(input.market.changePct) >= 5 ? "CRITICAL" : "WARNING",
        title: `${input.market.cropName} market trending down`,
        message: `${input.market.changePct.toFixed(1)}% change — review sell/hold strategy for ${farmLabel}.`,
        createdAt: iso(input.market.generatedAt ?? now),
      });
    } else if (trend === "UP" && Math.abs(input.market.changePct) >= 3) {
      drafts.push({
        id: `market-${input.farmId}-${input.market.cropName}-up`,
        type: "MARKET",
        severity: "INFO",
        title: `${input.market.cropName} prices rising`,
        message: `Up ${input.market.changePct.toFixed(1)}% — favorable window to plan sales.`,
        createdAt: iso(input.market.generatedAt ?? now),
      });
    }
  }

  // Disease detection
  for (const d of input.diseases) {
    if (/healthy|low risk|no disease/i.test(d.diseaseName)) continue;
    const severity: AlertSeverity =
      d.confidence >= 80 ? "CRITICAL" : d.confidence >= 55 ? "WARNING" : "INFO";
    if (severity === "INFO") continue;
    drafts.push({
      id: `disease-${d.id}`,
      type: "DISEASE",
      severity,
      title: `${d.diseaseName} on ${d.cropName}`,
      message: `${d.confidence.toFixed(0)}% confidence at ${farmLabel}. Scout and treat promptly.`,
      createdAt: iso(d.createdAt),
    });
  }

  // Yield prediction signals (status-based, no Gemini call)
  const hasFailed = input.cropStatuses.some((s) => s === "FAILED");
  const hasActive = input.cropStatuses.some((s) => s === "GROWING" || s === "PLANTED");
  if (hasFailed) {
    drafts.push({
      id: `yield-${input.farmId}-failed`,
      type: "YIELD",
      severity: "CRITICAL",
      title: `Yield risk · failed crop on ${farmLabel}`,
      message: "A crop is marked FAILED — reassess planting and recovery options.",
      createdAt: iso(now),
    });
  } else if (!hasActive) {
    drafts.push({
      id: `yield-${input.farmId}-inactive`,
      type: "YIELD",
      severity: "WARNING",
      title: `No active crop for yield tracking`,
      message: `Register a growing crop on ${farmLabel} to unlock yield predictions.`,
      createdAt: iso(now),
    });
  } else if (input.currentCropName) {
    drafts.push({
      id: `yield-${input.farmId}-monitor`,
      type: "YIELD",
      severity: "INFO",
      title: `Yield monitoring active · ${input.currentCropName}`,
      message: `Keep soil moisture and nutrition on track for ${input.season} ${input.currentCropName} on ${input.soilType} soil.`,
      createdAt: iso(now),
    });
  }

  // Farm health score
  if (input.health) {
    const score = input.health.farmScore;
    if (score < 55) {
      drafts.push({
        id: `health-${input.farmId}-critical`,
        type: "HEALTH",
        severity: "CRITICAL",
        title: `Farm health critical · score ${score}`,
        message: input.health.recommendation,
        createdAt: iso(input.health.generatedAt ?? now),
      });
    } else if (score < 70) {
      drafts.push({
        id: `health-${input.farmId}-warning`,
        type: "HEALTH",
        severity: "WARNING",
        title: `Farm health needs attention · score ${score}`,
        message: input.health.recommendation,
        createdAt: iso(input.health.generatedAt ?? now),
      });
    } else {
      drafts.push({
        id: `health-${input.farmId}-stable`,
        type: "HEALTH",
        severity: "INFO",
        title: `Farm health stable · score ${score}`,
        message: input.health.recommendation,
        createdAt: iso(input.health.generatedAt ?? now),
      });
    }
  }

  // Crop recommendation (heuristic — no Gemini)
  const rec = buildHeuristicCropRecommendation({
    location: input.location,
    soilType: input.soilType,
    areaAcres: input.areaAcres,
    season: input.season,
    currentCropName: input.currentCropName,
    previousCrops: input.previousCropNames,
    weather: input.weather
      ? {
          temperatureC: input.weather.temperatureC,
          humidity: input.weather.humidity,
          rainfallMm: input.weather.rainfallMm,
          condition: input.weather.condition,
        }
      : null,
  });
  const top = rec.recommendedCrops[0];
  if (top) {
    drafts.push({
      id: `crop-rec-${input.farmId}-${top.cropName.toLowerCase().replace(/\s+/g, "-")}`,
      type: "CROP_RECOMMENDATION",
      severity: "INFO",
      title: `Suggested next crop · ${top.cropName}`,
      message: `${top.confidence}% confidence — ${top.reason}`,
      createdAt: iso(now),
    });
  }

  const rank: Record<AlertSeverity, number> = {
    CRITICAL: 0,
    WARNING: 1,
    INFO: 2,
  };

  return drafts.sort((a, b) => {
    const bySev = rank[a.severity] - rank[b.severity];
    if (bySev !== 0) return bySev;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}
