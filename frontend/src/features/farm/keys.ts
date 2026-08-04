export const farmKeys = {
  all: ["farms"] as const,
  lists: () => [...farmKeys.all, "list"] as const,
  list: () => [...farmKeys.lists()] as const,
  details: () => [...farmKeys.all, "detail"] as const,
  detail: (id: string) => [...farmKeys.details(), id] as const,
};
