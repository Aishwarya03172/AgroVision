import { Link } from "react-router-dom";
import { WidgetCard } from "@/components/dashboard/WidgetCard";
import { ErrorState } from "@/components/ErrorState";
import { Skeleton } from "@/components/dashboard/DashboardSkeleton";
import { formatNumber } from "@/utils/dashboard";
import type { FarmHealthScore } from "@/features/predictions/api";

type HealthScoreWidgetProps = {
  health?: FarmHealthScore;
  farmName?: string;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
};

function scoreTone(score: number): string {
  if (score >= 75) return "text-emerald-700 dark:text-emerald-400";
  if (score >= 55) return "text-amber-700 dark:text-amber-400";
  return "text-rose-700 dark:text-rose-400";
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-slate-500 dark:text-slate-400">{label}</span>
        <span className="font-semibold text-slate-800 dark:text-slate-100">
          {formatNumber(value, 0)}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-emerald-600 transition-all dark:bg-emerald-500"
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
}

export function HealthScoreWidget({
  health,
  farmName,
  isLoading,
  isError,
  onRetry,
}: HealthScoreWidgetProps) {
  const overall = health?.farmScore ?? health?.overallScore;
  const recommendation =
    health?.recommendation ?? health?.recommendations?.[0];

  return (
    <WidgetCard
      title="Farm Health Score"
      subtitle={farmName ?? "Composite yield · disease · weather · market"}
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
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : isError && !health ? (
        <ErrorState
          title="Health score unavailable"
          message="Could not compute farm health for this farm."
          onRetry={onRetry}
        />
      ) : !health || overall == null ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Select a farm to see its health score.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-center dark:border-slate-800 dark:bg-slate-800/40">
            <p className="text-xs uppercase tracking-wide text-slate-500">
              Overall farm score
            </p>
            <p
              className={`mt-1 text-4xl font-bold ${scoreTone(overall)}`}
            >
              {formatNumber(overall, 0)}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <ScoreBar label="Yield" value={health.yieldScore} />
            <ScoreBar label="Disease" value={health.diseaseScore} />
            <ScoreBar label="Weather" value={health.weatherScore} />
            <ScoreBar label="Market" value={health.marketScore} />
          </div>

          {recommendation ? (
            <div className="rounded-xl border border-emerald-900/10 p-3 dark:border-emerald-100/10">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                AI recommendation
              </p>
              <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
                {recommendation}
              </p>
            </div>
          ) : null}
        </div>
      )}
    </WidgetCard>
  );
}
