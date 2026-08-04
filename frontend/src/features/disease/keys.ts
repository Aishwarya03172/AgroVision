export const diseaseKeys = {
  all: ["disease"] as const,
  history: (farmId?: string) =>
    [...diseaseKeys.all, "history", farmId ?? "all"] as const,
};
