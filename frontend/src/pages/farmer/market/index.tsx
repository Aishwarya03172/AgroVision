import { type ReactNode, lazy, Suspense, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { ErrorState } from "@/components/ErrorState";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from "@/components/ui/Table";
import { useFarms } from "@/features/farm/hooks";
import {
  useMarketCrops,
  useMarketHistory,
  useMarketPredictions,
  useMarketPrices,
} from "@/features/market/hooks";
import { selectClassName } from "@/lib/selectClassName";
import { formatNumber } from "@/utils/dashboard";

const MarketHistoryChart = lazy(() =>
  import("@/pages/farmer/market/MarketHistoryChart").then((m) => ({
    default: m.MarketHistoryChart,
  }))
);

export function MarketPage() {
  const [params, setParams] = useSearchParams();
  const cropsQuery = useMarketCrops();
  const farmsQuery = useFarms();
  const crops = cropsQuery.data ?? [];
  const cropName = params.get("crop") ?? crops[0] ?? "Wheat";
  const farmId = params.get("farmId") ?? farmsQuery.data?.[0]?.id;

  useEffect(() => {
    if (!params.get("crop") && crops[0]) {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set("crop", crops[0]);
          return next;
        },
        { replace: true }
      );
    }
  }, [crops, params, setParams]);

  const pricesQuery = useMarketPrices(cropName, 20);
  const historyQuery = useMarketHistory(cropName);
  const predictionsQuery = useMarketPredictions(cropName, farmId);

  const loading =
    cropsQuery.isLoading ||
    pricesQuery.isLoading ||
    historyQuery.isLoading ||
    predictionsQuery.isLoading;

  // Predictions now always return a fallback forecast — only hard-fail if all feeds error.
  const hardError =
    pricesQuery.isError &&
    historyQuery.isError &&
    predictionsQuery.isError;

  const advice = predictionsQuery.data?.advice;
  const history = historyQuery.data;

  const trendTone =
    history?.trend === "UP"
      ? ("success" as const)
      : history?.trend === "DOWN"
        ? ("danger" as const)
        : ("neutral" as const);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Market
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Live mandi prices, trends, and selling recommendations.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <label className="block min-w-[12rem]">
            <span className="mb-1 block text-xs font-medium text-slate-500">
              Crop
            </span>
            <select
              className={selectClassName}
              value={cropName}
              onChange={(e) =>
                setParams((prev) => {
                  const next = new URLSearchParams(prev);
                  next.set("crop", e.target.value);
                  return next;
                })
              }
            >
              {(crops.length ? crops : [cropName]).map((crop) => (
                <option key={crop} value={crop}>
                  {crop}
                </option>
              ))}
            </select>
          </label>
          {(farmsQuery.data?.length ?? 0) > 0 ? (
            <label className="block min-w-[12rem]">
              <span className="mb-1 block text-xs font-medium text-slate-500">
                Farm context
              </span>
              <select
                className={selectClassName}
                value={farmId ?? ""}
                onChange={(e) =>
                  setParams((prev) => {
                    const next = new URLSearchParams(prev);
                    next.set("farmId", e.target.value);
                    return next;
                  })
                }
              >
                {farmsQuery.data?.map((farm) => (
                  <option key={farm.id} value={farm.id}>
                    {farm.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
        </div>
      ) : hardError ? (
        <ErrorState
          title="Market data unavailable"
          message="Could not load prices or predictions."
          onRetry={() => {
            void pricesQuery.refetch();
            void historyQuery.refetch();
            void predictionsQuery.refetch();
          }}
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Crop" value={history?.cropName ?? cropName} />
            <Stat
              label="Trend"
              value={
                history
                  ? `${history.trend === "FLAT" ? "Stable" : history.trend} ${history.changePct >= 0 ? "+" : ""}${history.changePct.toFixed(1)}%`
                  : "—"
              }
              badge={
                <Badge tone={trendTone}>
                  {history?.trend === "FLAT"
                    ? "Stable"
                    : (history?.trend ?? "—")}
                </Badge>
              }
            />
            <Stat
              label="Avg price"
              value={
                predictionsQuery.data
                  ? `₹${formatNumber(predictionsQuery.data.currentAveragePrice, 0)}`
                  : "—"
              }
              hint="per quintal"
            />
            <Stat
              label="Confidence"
              value={advice ? `${formatNumber(advice.confidence, 0)}%` : "—"}
              hint={advice?.action.replaceAll("_", " ")}
            />
          </div>

          {advice ? (
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle>Market Forecast</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">
                      {predictionsQuery.data?.season}
                      {predictionsQuery.data?.forecastPeriod
                        ? ` · ${predictionsQuery.data.forecastPeriod}`
                        : ""}
                      {" · Data Source: "}
                      {predictionsQuery.data?.source ??
                        "AI historical estimate"}
                    </p>
                  </div>
                  <StatusBadge status={advice.action} />
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  {advice.summary}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {advice.rationale}
                </p>
                <p className="text-xs text-slate-500">
                  Outlook: {advice.priceOutlook}
                </p>
                <p className="text-xs text-slate-500">
                  Window: {advice.suggestedWindow}
                </p>
                {advice.risks ? (
                  <p className="text-xs text-amber-700 dark:text-amber-400">
                    Risks: {advice.risks}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Price history (30 days)</CardTitle>
            </CardHeader>
            <CardContent>
              {historyQuery.isError ? (
                <ErrorState
                  title="History unavailable"
                  onRetry={() => void historyQuery.refetch()}
                />
              ) : history?.series?.length ? (
                <Suspense fallback={<Skeleton className="h-64 w-full" />}>
                  <MarketHistoryChart series={history.series} />
                </Suspense>
              ) : (
                <EmptyState
                  title="No history"
                  description="No price series returned for this crop."
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Current prices</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {pricesQuery.isError ? (
                <ErrorState
                  title="Prices unavailable"
                  onRetry={() => void pricesQuery.refetch()}
                />
              ) : (pricesQuery.data?.length ?? 0) === 0 ? (
                <EmptyState
                  title="No prices"
                  description="No mandi rows for this crop right now."
                />
              ) : (
                <Table>
                  <THead>
                    <TR>
                      <TH>Market</TH>
                      <TH>State</TH>
                      <TH>Modal</TH>
                      <TH>Min / Max</TH>
                      <TH>Source</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {pricesQuery.data?.map((row) => (
                      <TR key={row.id}>
                        <TD>{row.market}</TD>
                        <TD>{row.state ?? "—"}</TD>
                        <TD>₹{formatNumber(row.modalPrice, 0)}</TD>
                        <TD>
                          {row.minPrice != null
                            ? `₹${formatNumber(row.minPrice, 0)}`
                            : "—"}{" "}
                          /{" "}
                          {row.maxPrice != null
                            ? `₹${formatNumber(row.maxPrice, 0)}`
                            : "—"}
                        </TD>
                        <TD>{row.source}</TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
  badge,
}: {
  label: string;
  value: string;
  hint?: string;
  badge?: ReactNode;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {label}
          </p>
          {badge}
        </div>
        <p className="mt-2 truncate text-xl font-bold text-slate-900 dark:text-white">
          {value}
        </p>
        {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}
