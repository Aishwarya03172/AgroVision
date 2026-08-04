export const aiKeys = {
  all: ["ai"] as const,
  recommendations: (farmId?: string) =>
    [...aiKeys.all, "recommendations", farmId ?? "all"] as const,
};
