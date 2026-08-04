import { useQuery, useQueryClient } from "@tanstack/react-query";
import { aiApi } from "@/features/ai/api";
import { aiKeys } from "@/features/ai/keys";

export function useRecommendations(farmId?: string) {
  return useQuery({
    queryKey: aiKeys.recommendations(farmId),
    queryFn: async () => (await aiApi.listRecommendations(farmId)).data.data,
    staleTime: 60_000,
  });
}

export function useCropRecommendation(farmId?: string, enabled = true) {
  return useQuery({
    queryKey: aiKeys.cropRecommendation(farmId),
    queryFn: async () =>
      (await aiApi.cropRecommendation(farmId!)).data.data,
    enabled: Boolean(farmId) && enabled,
    staleTime: 5 * 60_000,
  });
}

export function invalidateAiQueries(
  queryClient: ReturnType<typeof useQueryClient>
) {
  return queryClient.invalidateQueries({ queryKey: aiKeys.all });
}
