import { useAnalyticsDashboard, useAnalyticsOverview } from "@/features/analytics/hooks";
import { useFarms, usePrefetchFarms } from "@/features/farm/hooks";
import { useCrops } from "@/features/crop/hooks";
import { useCurrentWeather, useWeatherForecast } from "@/features/weather/hooks";
import { useIrrigationDashboard } from "@/features/irrigation/hooks";
import {
  useMarketHistory,
  useMarketPredictions,
  useMarketPrices,
} from "@/features/market/hooks";
import { useSchemes } from "@/features/schemes/hooks";
import { useDiseaseHistory } from "@/features/disease/hooks";
import {
  useCropRecommendation,
  useRecommendations,
} from "@/features/ai/hooks";
import { useFarmHealthScore } from "@/features/predictions/hooks";
import {
  useAlerts,
  useClearAlerts,
  useMarkAlertRead,
} from "@/features/alerts/hooks";
import { useEffect, useMemo } from "react";

export function useFarmerDashboard(fallbackMarketCrop = "Rice") {
  const prefetchFarms = usePrefetchFarms();

  // Warm farms cache as soon as dashboard mounts (also used by weather).
  useEffect(() => {
    void prefetchFarms();
  }, [prefetchFarms]);

  const overview = useAnalyticsOverview();
  const analytics = useAnalyticsDashboard();
  const farms = useFarms();
  const crops = useCrops();
  const irrigation = useIrrigationDashboard();
  const disease = useDiseaseHistory();
  const recommendations = useRecommendations();
  const schemes = useSchemes({ page: 1, pageSize: 6 });

  // Prefer a farm with coordinates so weather resolves to OpenWeather.
  const primaryFarm =
    farms.data?.find((f) => f.latitude != null && f.longitude != null) ??
    farms.data?.[0];
  const primaryFarmId = primaryFarm?.id;

  const marketCrop = useMemo(() => {
    const farmCrops =
      crops.data?.filter((c) => !primaryFarmId || c.farmId === primaryFarmId) ??
      [];
    const active =
      farmCrops.find((c) => c.status === "GROWING" || c.status === "PLANTED") ??
      farmCrops[0];
    return active?.name ?? fallbackMarketCrop;
  }, [crops.data, primaryFarmId, fallbackMarketCrop]);

  const marketPrices = useMarketPrices(marketCrop);
  const marketHistory = useMarketHistory(marketCrop);
  const weather = useCurrentWeather(primaryFarmId);
  const forecast = useWeatherForecast(primaryFarmId);
  const predictions = useMarketPredictions(marketCrop, primaryFarmId);
  const healthScore = useFarmHealthScore(primaryFarmId, Boolean(primaryFarmId));
  const cropRecommendation = useCropRecommendation(
    primaryFarmId,
    Boolean(primaryFarmId)
  );
  const alertsQuery = useAlerts(primaryFarmId, Boolean(primaryFarmId));
  const markAlertRead = useMarkAlertRead(primaryFarmId);
  const clearAlerts = useClearAlerts(primaryFarmId);

  const isBootstrapping =
    overview.isLoading ||
    farms.isLoading ||
    crops.isLoading ||
    analytics.isLoading;

  const hardError =
    overview.isError && farms.isError
      ? overview.error
      : overview.isError
        ? overview.error
        : farms.isError
          ? farms.error
          : null;

  return {
    overview,
    analytics,
    farms,
    crops,
    irrigation,
    disease,
    recommendations,
    schemes,
    marketPrices,
    marketHistory,
    predictions,
    weather,
    forecast,
    healthScore,
    cropRecommendation,
    primaryFarmId,
    primaryFarm,
    marketCrop,
    alertsQuery,
    markAlertRead,
    clearAlerts,
    isBootstrapping,
    hardError,
  };
}
