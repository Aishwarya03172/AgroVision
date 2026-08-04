export const aiKeys = {
  all: ["ai"] as const,
  recommendations: (farmId?: string) =>
    [...aiKeys.all, "recommendations", farmId ?? "all"] as const,
  cropRecommendation: (farmId?: string) =>
    [...aiKeys.all, "crop-recommendation", farmId ?? "none"] as const,
};
