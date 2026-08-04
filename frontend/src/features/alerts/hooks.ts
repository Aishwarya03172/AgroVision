import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { alertsApi } from "@/features/alerts/api";
import { alertKeys } from "@/features/alerts/keys";

export function useAlerts(farmId?: string, enabled = true) {
  return useQuery({
    queryKey: alertKeys.list(farmId),
    queryFn: async () => (await alertsApi.list(farmId)).data.data,
    enabled,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}

export function useMarkAlertRead(farmId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      (await alertsApi.markRead(id)).data.data,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: alertKeys.list(farmId) });
    },
  });
}

export function useClearAlerts(farmId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => (await alertsApi.clearAll(farmId)).data.data,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: alertKeys.list(farmId) });
    },
  });
}
