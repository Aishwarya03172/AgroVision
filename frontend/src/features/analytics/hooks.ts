import { useQuery, useQueryClient } from "@tanstack/react-query";
import { analyticsApi } from "@/features/analytics/api";
import { analyticsKeys } from "@/features/analytics/keys";

export function useAnalyticsOverview() {
  return useQuery({
    queryKey: analyticsKeys.overview(),
    queryFn: async () => (await analyticsApi.overview()).data.data,
    staleTime: 60_000,
  });
}

export function useAnalyticsDashboard() {
  return useQuery({
    queryKey: analyticsKeys.dashboard(),
    queryFn: async () => (await analyticsApi.dashboard()).data.data,
    staleTime: 60_000,
  });
}

export function invalidateAnalyticsQueries(
  queryClient: ReturnType<typeof useQueryClient>
) {
  return queryClient.invalidateQueries({ queryKey: analyticsKeys.all });
}
