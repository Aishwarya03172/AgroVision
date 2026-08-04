export const alertKeys = {
  all: ["alerts"] as const,
  list: (farmId?: string) =>
    [...alertKeys.all, "list", farmId ?? "all"] as const,
};
