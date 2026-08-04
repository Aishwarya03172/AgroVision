import { useQuery, useQueryClient } from "@tanstack/react-query";
import { marketApi } from "@/features/market/api";
import { marketKeys } from "@/features/market/keys";

export function useMarketPrices(cropName = "Wheat", limit = 8) {
  return useQuery({
    queryKey: marketKeys.prices(cropName),
    queryFn: async () =>
      (await marketApi.prices({ cropName, limit })).data.data,
    staleTime: 5 * 60_000,
  });
}

/** Crop names exposed by the market API meta (for selectors). */
export function useMarketCrops() {
  return useQuery({
    queryKey: [...marketKeys.all, "crop-options"] as const,
    queryFn: async () => {
      const res = await marketApi.prices({ limit: 1 });
      return res.data.meta?.crops ?? [];
    },
    staleTime: 10 * 60_000,
  });
}

export function useMarketHistory(cropName = "Wheat") {
  return useQuery({
    queryKey: marketKeys.history(cropName),
    queryFn: async () =>
      (await marketApi.history({ cropName, days: 30 })).data.data,
    staleTime: 5 * 60_000,
  });
}

export function useMarketPredictions(cropName = "Wheat", farmId?: string) {
  return useQuery({
    queryKey: marketKeys.predictions(cropName, farmId),
    queryFn: async () =>
      (await marketApi.predictions({ cropName, farmId })).data.data,
    staleTime: 5 * 60_000,
  });
}

export function invalidateMarketQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  cropName?: string
) {
  if (cropName) {
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: marketKeys.prices(cropName) }),
      queryClient.invalidateQueries({ queryKey: marketKeys.history(cropName) }),
    ]);
  }
  return queryClient.invalidateQueries({ queryKey: marketKeys.all });
}
