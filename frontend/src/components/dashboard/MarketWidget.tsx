import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Link } from "react-router-dom";
import { WidgetCard } from "@/components/dashboard/WidgetCard";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { ErrorState } from "@/components/ErrorState";
import { Skeleton } from "@/components/dashboard/DashboardSkeleton";
import { formatNumber } from "@/utils/dashboard";
import type {
  MarketHistory,
  MarketPredictions,
  MarketPrice,
} from "@/types/dashboard";

type MarketWidgetProps = {
  prices?: MarketPrice[];
  history?: MarketHistory | null;
  predictions?: MarketPredictions | null;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
};

export function MarketWidget({
  prices = [],
  history,
  predictions,
  isLoading,
  isError,
  onRetry,
}: MarketWidgetProps) {
  return (
    <WidgetCard
      title="Market Prices"
      subtitle={
        history
          ? `${history.cropName} · ${history.trend} ${history.changePct.toFixed(1)}%`
          : "Live mandi prices + AI selling advice"
      }
      action={
        <div className="flex items-center gap-2">
          {predictions?.advice ? (
            <StatusBadge status={predictions.advice.action} />
          ) : null}
          <Link
            to="/market"
            className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
          >
            View all
          </Link>
        </div>
      }
    >
      {isLoading ? (
        <Skeleton className="h-56 w-full" />
      ) : isError ? (
        <ErrorState title="Market data unavailable" onRetry={onRetry} />
      ) : (
        <div className="space-y-4">
          {history?.series?.length ? (
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={history.series}>
                  <defs>
                    <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#059669" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#059669" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="date" hide />
                  <YAxis
                    width={48}
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v: number) => `${Math.round(v)}`}
                  />
                  <Tooltip
                    formatter={(value) => [
                      `₹${formatNumber(Number(value), 0)}`,
                      "Modal",
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="modalPrice"
                    stroke="#059669"
                    fill="url(#priceFill)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : null}

          {predictions?.advice ? (
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3 dark:border-emerald-900 dark:bg-emerald-950/40">
              <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                AI recommendation · {predictions.advice.confidence}% confidence
              </p>
              <p className="mt-1 text-sm text-emerald-800 dark:text-emerald-300">
                {predictions.advice.summary}
              </p>
              <p className="mt-1 text-xs text-emerald-700/80 dark:text-emerald-400">
                Avg ₹{formatNumber(predictions.currentAveragePrice, 0)}/
                quintal · {predictions.advice.suggestedWindow}
              </p>
            </div>
          ) : null}

          <ul className="space-y-2">
            {prices.slice(0, 4).map((row) => (
              <li
                key={row.id}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-800 dark:text-slate-100">
                    {row.market}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {row.state ?? "—"} · {row.source}
                  </p>
                </div>
                <p className="font-semibold text-slate-900 dark:text-white">
                  ₹{formatNumber(row.modalPrice, 0)}
                </p>
              </li>
            ))}
            {prices.length === 0 ? (
              <p className="text-sm text-slate-500">No current price rows.</p>
            ) : null}
          </ul>
        </div>
      )}
    </WidgetCard>
  );
}
