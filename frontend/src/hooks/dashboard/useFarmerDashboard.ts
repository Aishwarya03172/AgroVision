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
import { useRecommendations } from "@/features/ai/hooks";
import { buildDashboardAlerts } from "@/utils/dashboard";
import { useEffect } from "react";

export function useFarmerDashboard(marketCrop = "Wheat") {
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
  const marketPrices = useMarketPrices(marketCrop);
  const marketHistory = useMarketHistory(marketCrop);

  // Prefer a farm with coordinates so weather resolves to OpenWeather.
  const primaryFarmId =
    farms.data?.find((f) => f.latitude != null && f.longitude != null)?.id ??
    farms.data?.[0]?.id;
  const weather = useCurrentWeather(primaryFarmId);
  const forecast = useWeatherForecast(primaryFarmId);
  const predictions = useMarketPredictions(marketCrop, primaryFarmId);

  const alerts = buildDashboardAlerts({
    diseases: disease.data ?? [],
    irrigation: irrigation.data,
    predictions: predictions.data,
  });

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
    primaryFarmId,
    alerts,
    isBootstrapping,
    hardError,
  };
}
