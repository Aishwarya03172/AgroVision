export const predictionKeys = {
  all: ["predictions"] as const,
  yield: (farmId: string, cropId: string) =>
    [...predictionKeys.all, "yield", farmId, cropId] as const,
  diseaseRisk: (farmId: string, cropId: string) =>
    [...predictionKeys.all, "disease-risk", farmId, cropId] as const,
  market: (farmId: string, cropId: string) =>
    [...predictionKeys.all, "market-forecast", farmId, cropId] as const,
  health: (farmId: string) =>
    [...predictionKeys.all, "health-score", farmId] as const,
};
