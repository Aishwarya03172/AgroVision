import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ErrorState } from "@/components/ErrorState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useFarms } from "@/features/farm/hooks";
import {
  useCurrentWeather,
  useWeatherForecast,
} from "@/features/weather/hooks";
import { selectClassName } from "@/lib/selectClassName";
import { formatWeatherSource } from "@/lib/weatherSource";
import { formatNumber } from "@/utils/dashboard";

export function WeatherPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const farmsQuery = useFarms();
  const farms = farmsQuery.data ?? [];
  const farmId = params.get("farmId") ?? farms[0]?.id;

  useEffect(() => {
    if (!params.get("farmId") && farms[0]?.id) {
      setParams({ farmId: farms[0].id }, { replace: true });
    }
  }, [farms, params, setParams]);

  const selectedFarm = farms.find((f) => f.id === farmId);
  const weatherQuery = useCurrentWeather(farmId);
  const forecastQuery = useWeatherForecast(farmId);

  const isLoading =
    farmsQuery.isLoading ||
    (Boolean(farmId) &&
      ((weatherQuery.isLoading && !weatherQuery.data) ||
        (forecastQuery.isLoading && !forecastQuery.data)));
  // Only hard-fail when current weather is missing; forecast can still render empty.
  const isError = weatherQuery.isError && !weatherQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Weather
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Live conditions and forecast for your farm.
          </p>
        </div>
        {farms.length > 0 ? (
          <label className="block min-w-[14rem]">
            <span className="mb-1 block text-xs font-medium text-slate-500">
              Farm
            </span>
            <select
              className={selectClassName}
              value={farmId ?? ""}
              onChange={(e) => setParams({ farmId: e.target.value })}
            >
              {farms.map((farm) => (
                <option key={farm.id} value={farm.id}>
                  {farm.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      {farmsQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
        </div>
      ) : farmsQuery.isError ? (
        <ErrorState
          title="Could not load farms"
          onRetry={() => void farmsQuery.refetch()}
        />
      ) : farms.length === 0 ? (
        <EmptyState
          title="No farms yet"
          description="Create a farm with coordinates to see weather."
          actionLabel="Go to Farms"
          onAction={() => navigate("/farms")}
        />
      ) : selectedFarm &&
        (selectedFarm.latitude == null || selectedFarm.longitude == null) &&
        !weatherQuery.data ? (
        <EmptyState
          title="Coordinates missing"
          description={`Add latitude and longitude for “${selectedFarm.name}” to unlock live weather.`}
          actionLabel="Edit farms"
          onAction={() => navigate("/farms")}
        />
      ) : isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
        </div>
      ) : isError ? (
        <ErrorState
          title="Weather unavailable"
          message="Could not load weather for this farm."
          onRetry={() => {
            void weatherQuery.refetch();
            void forecastQuery.refetch();
          }}
        />
      ) : !weatherQuery.data ? (
        <EmptyState
          title="No weather data"
          description="Weather is not available for the selected farm yet."
        />
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>
                {weatherQuery.data.farmName} · {weatherQuery.data.location}
              </CardTitle>
              <p className="text-xs text-slate-500">
                Updated {new Date(weatherQuery.data.recordedAt).toLocaleString()}
                {formatWeatherSource(weatherQuery.data.source)
                  ? ` · ${formatWeatherSource(weatherQuery.data.source)}`
                  : ""}
              </p>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap items-end justify-between gap-6">
                <div>
                  <p className="text-5xl font-bold text-slate-900 dark:text-white">
                    {formatNumber(weatherQuery.data.temperatureC, 1)}°C
                  </p>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                    {weatherQuery.data.condition}
                    {weatherQuery.data.feelsLikeC != null
                      ? ` · feels ${formatNumber(weatherQuery.data.feelsLikeC, 1)}°C`
                      : ""}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm sm:grid-cols-4">
                  <Metric
                    label="Humidity"
                    value={`${formatNumber(weatherQuery.data.humidity)}%`}
                  />
                  <Metric
                    label="Rainfall"
                    value={`${formatNumber(weatherQuery.data.rainfallMm, 1)} mm`}
                  />
                  <Metric
                    label="Wind"
                    value={`${formatNumber(weatherQuery.data.windSpeedMs, 1)} m/s`}
                  />
                  <Metric
                    label="Rain chance"
                    value={
                      weatherQuery.data.rainProbability != null
                        ? `${formatNumber(weatherQuery.data.rainProbability)}%`
                        : "—"
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Forecast</CardTitle>
            </CardHeader>
            <CardContent>
              {forecastQuery.data?.length ? (
                <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7">
                  {forecastQuery.data.slice(0, 7).map((day) => (
                    <div
                      key={day.date}
                      className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-center dark:border-slate-800 dark:bg-slate-800/60"
                    >
                      <p className="text-xs font-medium text-slate-500">
                        {day.date}
                      </p>
                      <p className="mt-2 text-lg font-semibold text-slate-900 dark:text-white">
                        {formatNumber(day.temperatureMaxC, 0)}° /{" "}
                        {formatNumber(day.temperatureMinC, 0)}°
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {day.condition}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Rain {formatNumber(day.rainProbability, 0)}% ·{" "}
                        {formatNumber(day.rainfallMm, 1)} mm
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Wind {formatNumber(day.windSpeedMs, 1)} m/s
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">No forecast available.</p>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-0.5 font-semibold text-slate-900 dark:text-white">
        {value}
      </p>
    </div>
  );
}
