import { api } from "@/lib/http";
import type { ApiSuccess } from "@/types";
import type { DiseaseDetection } from "@/types/dashboard";

export type YieldPrediction = {
  expectedYield: number;
  yieldUnit: string;
  confidence: number;
  factors: string[];
};

export type DiseaseRiskPrediction = {
  disease: string;
  confidence: number;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  treatment: string;
  prevention: string;
};

export type MarketForecastPrediction = {
  crop?: string;
  cropName?: string;
  location?: string;
  currentPrice: number;
  forecastPrice: number;
  trend: "UP" | "DOWN" | "FLAT" | "STABLE" | string;
  confidence: number;
  recommendation: string;
  unit?: string;
  currency?: string;
  action?: string;
  forecastPeriod?: string;
  source?: string;
};

export type FarmHealthScore = {
  farmId: string;
  farmName: string;
  /** Preferred overall score field */
  farmScore: number;
  /** Alias kept for older clients / AI page */
  overallScore?: number;
  yieldScore: number;
  diseaseScore: number;
  weatherScore: number;
  marketScore: number;
  statusScore?: number;
  recommendation: string;
  recommendations?: string[];
  generatedAt: string;
};

export type FarmCropBody = {
  farmId: string;
  cropId: string;
};

export const predictionsApi = {
  yield(body: FarmCropBody) {
    return api.post<ApiSuccess<YieldPrediction>>("/predictions/yield", body);
  },
  diseaseRisk(body: FarmCropBody) {
    return api.post<ApiSuccess<DiseaseRiskPrediction>>(
      "/predictions/disease-risk",
      body
    );
  },
  marketForecast(body: FarmCropBody) {
    return api.post<ApiSuccess<MarketForecastPrediction>>(
      "/predictions/market-forecast",
      body
    );
  },
  healthScore(farmId: string) {
    return api.get<ApiSuccess<FarmHealthScore>>(
      `/farms/${farmId}/health-score`
    );
  },
  detectDisease(cropId: string, farmId: string, image: File) {
    const form = new FormData();
    form.append("farmId", farmId);
    form.append("image", image);
    return api.post<ApiSuccess<DiseaseDetection>>(
      `/ai/disease/${cropId}`,
      form,
      {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 90_000,
      }
    );
  },
};
