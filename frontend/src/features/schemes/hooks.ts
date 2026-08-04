import { useQuery, useQueryClient } from "@tanstack/react-query";
import { schemesApi } from "@/features/schemes/api";
import { schemeKeys } from "@/features/schemes/keys";

export function useSchemes(params?: {
  search?: string;
  state?: string;
  category?: string;
  page?: number;
  pageSize?: number;
}) {
  return useQuery({
    queryKey: schemeKeys.list(params),
    queryFn: async () => {
      const res = await schemesApi.list(params);
      return { schemes: res.data.data, meta: res.data.meta };
    },
    staleTime: 10 * 60_000,
  });
}

export function invalidateSchemeQueries(
  queryClient: ReturnType<typeof useQueryClient>
) {
  return queryClient.invalidateQueries({ queryKey: schemeKeys.all });
}
