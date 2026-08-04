export const cropKeys = {
  all: ["crops"] as const,
  lists: () => [...cropKeys.all, "list"] as const,
  list: (farmId?: string) => [...cropKeys.lists(), farmId ?? "all"] as const,
  details: () => [...cropKeys.all, "detail"] as const,
  detail: (id: string) => [...cropKeys.details(), id] as const,
};
