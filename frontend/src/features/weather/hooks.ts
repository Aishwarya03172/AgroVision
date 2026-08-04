import { useQuery, useQueryClient } from "@tanstack/react-query";
import { weatherApi } from "@/features/weather/api";
import { weatherKeys } from "@/features/weather/keys";
import { isOpenWeatherSource } from "@/lib/weatherSource";

export function useCurrentWeather(farmId?: string) {
  return useQuery({
    queryKey: weatherKeys.current(farmId ?? "none"),
    queryFn: async () => {
      const first = (await weatherApi.current(farmId!)).data.data;
      // If API still returns estimate (stale path), force one OpenWeather refresh.
      if (!isOpenWeatherSource(first.source)) {
        return (await weatherApi.current(farmId!, { refresh: true })).data.data;
      }
      return first;
    },
    enabled: Boolean(farmId),
    staleTime: 2 * 60_000,
    refetchOnWindowFocus: true,
  });
}

export function useWeatherForecast(farmId?: string) {
  return useQuery({
    queryKey: weatherKeys.forecast(farmId ?? "none"),
    queryFn: async () => (await weatherApi.forecast(farmId!)).data.data,
    enabled: Boolean(farmId),
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: true,
  });
}

export function invalidateWeatherQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  farmId?: string
) {
  if (farmId) {
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: weatherKeys.current(farmId) }),
      queryClient.invalidateQueries({ queryKey: weatherKeys.forecast(farmId) }),
    ]);
  }
  return queryClient.invalidateQueries({ queryKey: weatherKeys.all });
}
