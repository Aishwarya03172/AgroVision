export const irrigationKeys = {
  all: ["irrigation"] as const,
  dashboard: (farmId?: string) =>
    [...irrigationKeys.all, "dashboard", farmId ?? "all"] as const,
  list: (params?: Record<string, unknown>) =>
    [...irrigationKeys.all, "list", params ?? {}] as const,
};
