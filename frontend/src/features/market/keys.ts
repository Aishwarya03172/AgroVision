export const marketKeys = {
  all: ["market"] as const,
  prices: (crop: string) => [...marketKeys.all, "prices", crop] as const,
  history: (crop: string) => [...marketKeys.all, "history", crop] as const,
  predictions: (crop: string, farmId?: string) =>
    [...marketKeys.all, "predictions", crop, farmId ?? "none"] as const,
};
