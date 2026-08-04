import { useQuery, useQueryClient } from "@tanstack/react-query";
import { diseaseApi } from "@/features/disease/api";
import { diseaseKeys } from "@/features/disease/keys";

export function useDiseaseHistory(farmId?: string) {
  return useQuery({
    queryKey: diseaseKeys.history(farmId),
    queryFn: async () => (await diseaseApi.history(farmId)).data.data,
    staleTime: 60_000,
  });
}

export function invalidateDiseaseQueries(
  queryClient: ReturnType<typeof useQueryClient>
) {
  return queryClient.invalidateQueries({ queryKey: diseaseKeys.all });
}
