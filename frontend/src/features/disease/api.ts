import { api } from "@/lib/http";
import type { ApiSuccess } from "@/types";
import type { DiseaseDetection } from "@/types/dashboard";

export const diseaseApi = {
  history(farmId?: string) {
    return api.get<ApiSuccess<DiseaseDetection[]>>("/disease/history", {
      params: farmId ? { farmId } : undefined,
    });
  },
};
