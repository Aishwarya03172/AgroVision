export const schemeKeys = {
  all: ["schemes"] as const,
  lists: () => [...schemeKeys.all, "list"] as const,
  list: (params?: Record<string, unknown>) =>
    [...schemeKeys.lists(), params ?? {}] as const,
  detail: (id: string) => [...schemeKeys.all, "detail", id] as const,
};
