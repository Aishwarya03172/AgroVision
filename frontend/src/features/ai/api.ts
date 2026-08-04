import { api } from "@/lib/http";
import type { ApiSuccess } from "@/types";
import type { Recommendation } from "@/types/dashboard";

export const aiApi = {
  listRecommendations(farmId?: string) {
    return api.get<ApiSuccess<Recommendation[]>>("/ai/recommendations", {
      params: farmId ? { farmId } : undefined,
    });
  },
};
