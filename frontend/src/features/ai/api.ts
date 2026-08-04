import { api } from "@/lib/http";
import type { ApiSuccess } from "@/types";
import type { Recommendation } from "@/types/dashboard";

export type RecommendedCrop = {
  cropName: string;
  confidence: number;
  reason: string;
};

export type CropRecommendationResponse = {
  farmId: string;
  farmName: string;
  location?: string;
  soilType?: string;
  areaAcres?: number;
  season?: string;
  currentCrop?: string | null;
  recommendedCrops: RecommendedCrop[];
  recommendation: string;
  generatedAt?: string;
};

export const aiApi = {
  listRecommendations(farmId?: string) {
    return api.get<ApiSuccess<Recommendation[]>>("/ai/recommendations", {
      params: farmId ? { farmId } : undefined,
    });
  },
  cropRecommendation(farmId: string) {
    return api.post<ApiSuccess<CropRecommendationResponse>>(
      "/ai/crop-recommendation",
      { farmId },
      { timeout: 60_000 }
    );
  },
};
