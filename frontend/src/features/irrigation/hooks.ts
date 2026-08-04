import { useQuery, useQueryClient } from "@tanstack/react-query";
import { irrigationApi } from "@/features/irrigation/api";
import { irrigationKeys } from "@/features/irrigation/keys";

export function useIrrigationDashboard(farmId?: string) {
  return useQuery({
    queryKey: irrigationKeys.dashboard(farmId),
    queryFn: async () => (await irrigationApi.dashboard(farmId)).data.data,
    staleTime: 60_000,
  });
}

export function invalidateIrrigationQueries(
  queryClient: ReturnType<typeof useQueryClient>
) {
  return queryClient.invalidateQueries({ queryKey: irrigationKeys.all });
}
