import { lazy, Suspense } from "react";
import { useAuth } from "@/auth/useAuth";
import { ErrorState } from "@/components/ErrorState";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import {
  AiWidget,
  CropRecommendationWidget,
  CropWidget,
  DashboardSkeleton,
  FarmWidget,
  HealthScoreWidget,
  NotificationWidget,
  SchemesWidget,
  SummaryCards,
  WeatherWidget,
} from "@/components/dashboard";
import { Skeleton } from "@/components/ui/Skeleton";
import { useFarmerDashboard } from "@/hooks/dashboard";

const MarketWidget = lazy(() =>
  import("@/components/dashboard/MarketWidget").then((m) => ({
    default: m.MarketWidget,
  }))
);
const AnalyticsWidget = lazy(() =>
  import("@/components/dashboard/AnalyticsWidget").then((m) => ({
    default: m.AnalyticsWidget,
  }))
);

function ChartFallback() {
  return <Skeleton className="h-72 w-full rounded-2xl" />;
}

export function FarmerDashboardPage() {
  const { user } = useAuth();
  const dash = useFarmerDashboard("Rice");

  if (dash.isBootstrapping) {
    return (
      <div className="space-y-4">
        <Header userName={user?.firstName} />
        <DashboardSkeleton />
      </div>
    );
  }

  if (dash.hardError) {
    return (
      <div className="space-y-4">
        <Header userName={user?.firstName} />
        <ErrorState
          title="Dashboard failed to load"
          message="Check your connection and try again."
          onRetry={() => {
            void dash.overview.refetch();
            void dash.farms.refetch();
            void dash.analytics.refetch();
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Header userName={user?.firstName} />

      <SummaryCards
        overview={dash.overview.data}
        schemeCount={dash.schemes.data?.meta.total}
        unreadAlerts={dash.alertsQuery.data?.unreadCount ?? 0}
        marketHistory={dash.marketHistory.data}
        weatherTemp={dash.weather.data?.temperatureC}
        loading={dash.overview.isFetching && !dash.overview.data}
      />

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <WeatherWidget
            weather={dash.weather.data}
            forecast={dash.forecast.data}
            farmName={dash.primaryFarm?.name ?? dash.farms.data?.[0]?.name}
            isLoading={Boolean(dash.primaryFarmId) && dash.weather.isLoading}
            isError={dash.weather.isError}
            onRetry={() => {
              void dash.weather.refetch();
              void dash.forecast.refetch();
            }}
          />
        </div>
        <HealthScoreWidget
          health={dash.healthScore.data}
          farmName={dash.primaryFarm?.name ?? dash.healthScore.data?.farmName}
          isLoading={Boolean(dash.primaryFarmId) && dash.healthScore.isLoading}
          isError={dash.healthScore.isError}
          onRetry={() => void dash.healthScore.refetch()}
        />
      </div>

      <NotificationWidget
        alerts={dash.alertsQuery.data?.alerts}
        unreadCount={dash.alertsQuery.data?.unreadCount}
        isLoading={Boolean(dash.primaryFarmId) && dash.alertsQuery.isLoading}
        isError={dash.alertsQuery.isError}
        onRetry={() => void dash.alertsQuery.refetch()}
        onMarkRead={(id) => dash.markAlertRead.mutate(id)}
        onClearAll={() => dash.clearAlerts.mutate()}
        markingId={
          dash.markAlertRead.isPending
            ? (dash.markAlertRead.variables ?? null)
            : null
        }
        clearing={dash.clearAlerts.isPending}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <FarmWidget
          farms={dash.farms.data}
          isLoading={dash.farms.isLoading}
          isError={dash.farms.isError}
          onRetry={() => void dash.farms.refetch()}
        />
        <CropWidget
          crops={dash.crops.data}
          isLoading={dash.crops.isLoading}
          isError={dash.crops.isError}
          onRetry={() => void dash.crops.refetch()}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <ErrorBoundary title="Market widget failed">
          <Suspense fallback={<ChartFallback />}>
            <MarketWidget
              prices={dash.marketPrices.data}
              history={dash.marketHistory.data}
              predictions={dash.predictions.data}
              isLoading={
                dash.marketPrices.isLoading ||
                dash.marketHistory.isLoading ||
                dash.predictions.isLoading
              }
              isError={
                dash.marketPrices.isError &&
                dash.marketHistory.isError &&
                dash.predictions.isError
              }
              onRetry={() => {
                void dash.marketPrices.refetch();
                void dash.marketHistory.refetch();
                void dash.predictions.refetch();
              }}
            />
          </Suspense>
        </ErrorBoundary>
        <CropRecommendationWidget
          data={dash.cropRecommendation.data}
          farmName={
            dash.primaryFarm?.name ?? dash.cropRecommendation.data?.farmName
          }
          isLoading={
            Boolean(dash.primaryFarmId) && dash.cropRecommendation.isLoading
          }
          isError={dash.cropRecommendation.isError}
          onRetry={() => void dash.cropRecommendation.refetch()}
        />
      </div>

      <AiWidget
        recommendations={dash.recommendations.data}
        detections={dash.disease.data}
        isLoading={dash.recommendations.isLoading || dash.disease.isLoading}
        isError={dash.recommendations.isError && dash.disease.isError}
        onRetry={() => {
          void dash.recommendations.refetch();
          void dash.disease.refetch();
        }}
      />

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="xl:col-span-1">
          <SchemesWidget
            schemes={dash.schemes.data?.schemes}
            total={dash.schemes.data?.meta.total}
            isLoading={dash.schemes.isLoading}
            isError={dash.schemes.isError}
            onRetry={() => void dash.schemes.refetch()}
          />
        </div>
        <div className="xl:col-span-2">
          <ErrorBoundary title="Analytics widget failed">
            <Suspense fallback={<ChartFallback />}>
              <AnalyticsWidget
                analytics={dash.analytics.data}
                isLoading={dash.analytics.isLoading}
                isError={dash.analytics.isError}
                onRetry={() => void dash.analytics.refetch()}
              />
            </Suspense>
          </ErrorBoundary>
        </div>
      </div>
    </div>
  );
}

function Header({ userName }: { userName?: string }) {
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
        Farmer Dashboard
      </h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Welcome{userName ? `, ${userName}` : ""}. Live farm intelligence from your
        AgroVision API.
      </p>
    </div>
  );
}

export default FarmerDashboardPage;
