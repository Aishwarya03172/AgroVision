import { Link } from "react-router-dom";
import { WidgetCard } from "@/components/dashboard/WidgetCard";
import { ErrorState } from "@/components/ErrorState";
import { Skeleton } from "@/components/dashboard/DashboardSkeleton";
import { formatNumber } from "@/utils/dashboard";
import type { CurrentWeather, ForecastDay } from "@/types/dashboard";

type WeatherWidgetProps = {
  weather?: CurrentWeather;
  forecast?: ForecastDay[];
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  farmName?: string;
};

export function WeatherWidget({
  weather,
  forecast = [],
  isLoading,
  isError,
  onRetry,
  farmName,
}: WeatherWidgetProps) {
  return (
    <WidgetCard
      title="Weather Today"
      subtitle={weather?.location ?? farmName ?? "Select a farm with coordinates"}
      action={
        <Link
          to="/weather"
          className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
        >
          View all
        </Link>
      }
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : isError && !weather ? (
        <ErrorState
          title="Weather unavailable"
          message="Could not load weather for this farm."
          onRetry={onRetry}
        />
      ) : !weather ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Add farm coordinates to unlock live weather.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-4xl font-bold text-slate-900 dark:text-white">
                {formatNumber(weather.temperatureC, 1)}°C
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {weather.condition}
                {weather.feelsLikeC != null
                  ? ` · feels ${formatNumber(weather.feelsLikeC, 1)}°C`
                  : ""}
              </p>
              {weather.source ? (
                <p className="mt-1 text-[11px] text-slate-500">
                  {weather.source === "openweather" ||
                  weather.source.startsWith("openweather")
                    ? "source: openweather"
                    : `Data source: ${weather.source}`}
                </p>
              ) : null}
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-right text-xs text-slate-600 dark:text-slate-300">
              <span>Humidity</span>
              <span className="font-semibold">{formatNumber(weather.humidity)}%</span>
              <span>Rainfall</span>
              <span className="font-semibold">
                {formatNumber(weather.rainfallMm, 1)} mm
              </span>
              <span>Wind</span>
              <span className="font-semibold">
                {formatNumber(weather.windSpeedMs, 1)} m/s
              </span>
              <span>Rain chance</span>
              <span className="font-semibold">
                {weather.rainProbability != null
                  ? `${formatNumber(weather.rainProbability)}%`
                  : "—"}
              </span>
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Forecast
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {forecast.slice(0, 7).map((day) => (
                <div
                  key={day.date}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-2 text-center dark:border-slate-800 dark:bg-slate-800/60"
                >
                  <p className="text-[11px] font-medium text-slate-500">
                    {day.date.slice(5)}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                    {formatNumber(day.temperatureMaxC, 0)}°
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {formatNumber(day.rainProbability, 0)}% rain
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </WidgetCard>
  );
}
