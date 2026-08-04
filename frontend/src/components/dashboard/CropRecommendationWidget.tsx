import { Link } from "react-router-dom";
import { WidgetCard } from "@/components/dashboard/WidgetCard";
import { ErrorState } from "@/components/ErrorState";
import { Skeleton } from "@/components/dashboard/DashboardSkeleton";
import { formatNumber } from "@/utils/dashboard";
import type { CropRecommendationResponse } from "@/features/ai/api";

type CropRecommendationWidgetProps = {
  data?: CropRecommendationResponse;
  farmName?: string;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
};

export function CropRecommendationWidget({
  data,
  farmName,
  isLoading,
  isError,
  onRetry,
}: CropRecommendationWidgetProps) {
  const crops = data?.recommendedCrops ?? [];

  return (
    <WidgetCard
      title="Crop Recommendation"
      subtitle={
        farmName
          ? `${farmName}${data?.season ? ` · ${data.season}` : ""}`
          : "AI suggestions from soil, season & weather"
      }
      action={
        <Link
          to="/ai"
          className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
        >
          AI tools
        </Link>
      }
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : isError && !data ? (
        <ErrorState
          title="Recommendations unavailable"
          message="Could not load AI crop recommendations for this farm."
          onRetry={onRetry}
        />
      ) : crops.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Select a farm to generate crop recommendations.
        </p>
      ) : (
        <div className="space-y-4">
          <ul className="space-y-2">
            {crops.slice(0, 4).map((crop) => (
              <li
                key={`${crop.cropName}-${crop.confidence}`}
                className="rounded-xl border border-slate-100 px-3 py-2 dark:border-slate-800"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {crop.cropName}
                  </p>
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {formatNumber(crop.confidence, 0)}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500"
                    style={{
                      width: `${Math.max(0, Math.min(100, crop.confidence))}%`,
                    }}
                  />
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                  {crop.reason}
                </p>
              </li>
            ))}
          </ul>

          {data?.recommendation ? (
            <div className="rounded-xl border border-emerald-900/10 bg-slate-50 p-3 dark:border-emerald-100/10 dark:bg-slate-800/40">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                AI explanation
              </p>
              <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
                {data.recommendation}
              </p>
            </div>
          ) : null}
        </div>
      )}
    </WidgetCard>
  );
}
