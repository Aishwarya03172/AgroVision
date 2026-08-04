export const weatherKeys = {
  all: ["weather"] as const,
  current: (farmId: string) => [...weatherKeys.all, "current", farmId] as const,
  forecast: (farmId: string) =>
    [...weatherKeys.all, "forecast", farmId] as const,
};
