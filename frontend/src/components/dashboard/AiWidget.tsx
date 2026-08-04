import { WidgetCard } from "@/components/dashboard/WidgetCard";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { ErrorState } from "@/components/ErrorState";
import { Skeleton } from "@/components/dashboard/DashboardSkeleton";
import { diseaseSeverity, formatDateTime, formatNumber } from "@/utils/dashboard";
import type { DiseaseDetection, Recommendation } from "@/types/dashboard";

type AiWidgetProps = {
  recommendations?: Recommendation[];
  detections?: DiseaseDetection[];
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
};

export function AiWidget({
  recommendations = [],
  detections = [],
  isLoading,
  isError,
  onRetry,
}: AiWidgetProps) {
  const latestRec = recommendations[0];
  const topCrop = latestRec?.response?.crops?.[0];
  const latestDisease = detections[0];
  const severity = latestDisease ? diseaseSeverity(latestDisease) : null;

  return (
    <WidgetCard title="AI Insights" subtitle="Latest recommendations & detections">
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : isError ? (
        <ErrorState title="AI data unavailable" onRetry={onRetry} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-slate-100 p-3 dark:border-slate-800">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Crop recommendation
            </p>
            {latestRec && topCrop ? (
              <>
                <p className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                  {topCrop.cropName}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <StatusBadge status={topCrop.riskLevel} />
                  <span className="text-xs text-slate-500">
                    Suitability {formatNumber(topCrop.suitabilityScore)}%
                  </span>
                </div>
                <p className="mt-2 line-clamp-3 text-sm text-slate-600 dark:text-slate-300">
                  {latestRec.response.summary ?? topCrop.whyRecommended}
                </p>
                <p className="mt-2 text-xs text-slate-400">
                  {latestRec.farm.name} · {formatDateTime(latestRec.createdAt)}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-slate-500">
                No recommendations yet. Run AI crop advice from a farm.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-100 p-3 dark:border-slate-800">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Disease detection
            </p>
            {latestDisease ? (
              <>
                <p className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                  {latestDisease.diseaseName}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <StatusBadge
                    status={
                      severity === "critical"
                        ? "FAILED"
                        : severity === "warning"
                          ? "WAIT"
                          : "COMPLETED"
                    }
                  />
                  <span className="text-xs text-slate-500">
                    Confidence {formatNumber(latestDisease.confidence, 0)}%
                  </span>
                </div>
                <p className="mt-2 line-clamp-3 text-sm text-slate-600 dark:text-slate-300">
                  {latestDisease.symptoms}
                </p>
                <p className="mt-2 text-xs text-slate-400">
                  {latestDisease.crop.name} · {formatDateTime(latestDisease.createdAt)}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-slate-500">
                No disease scans yet.
              </p>
            )}
          </div>
        </div>
      )}
    </WidgetCard>
  );
}
