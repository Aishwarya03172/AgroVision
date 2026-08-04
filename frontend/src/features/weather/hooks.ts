import { useQuery, useQueryClient } from "@tanstack/react-query";
import { weatherApi } from "@/features/weather/api";
import { weatherKeys } from "@/features/weather/keys";
import {
  isClimateEstimateSource,
  isOpenWeatherSource,
} from "@/lib/weatherSource";
import type { CurrentWeather } from "@/types/dashboard";

async function fetchCurrentPreferringOpenWeather(
  farmId: string
): Promise<CurrentWeather> {
  const first = (await weatherApi.current(farmId)).data.data;
  if (isOpenWeatherSource(first.source)) {
    return { ...first, source: "openweather" };
  }

  // Stale estimate / non-live source — force cache bypass on the API.
  const refreshed = (await weatherApi.current(farmId, { refresh: true })).data
    .data;
  if (isOpenWeatherSource(refreshed.source)) {
    return { ...refreshed, source: "openweather" };
  }

  // Prefer first payload only if refresh still failed; never keep estimate if
  // either response was OpenWeather-labeled.
  return isOpenWeatherSource(first.source)
    ? { ...first, source: "openweather" }
    : refreshed;
}

export function useCurrentWeather(farmId?: string) {
  return useQuery({
    queryKey: weatherKeys.current(farmId ?? "none"),
    queryFn: async () => fetchCurrentPreferringOpenWeather(farmId!),
    enabled: Boolean(farmId),
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: true,
    refetchOnMount: "always",
    // Drop cached estimate entries so they cannot paint on the dashboard.
    placeholderData: (previous) =>
      previous && isClimateEstimateSource(previous.source)
        ? undefined
        : previous,
  });
}

export function useWeatherForecast(farmId?: string) {
  return useQuery({
    queryKey: weatherKeys.forecast(farmId ?? "none"),
    queryFn: async () => {
      const days = (await weatherApi.forecast(farmId!)).data.data;
      return days;
    },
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
