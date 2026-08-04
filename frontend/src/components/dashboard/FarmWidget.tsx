import { Link, useNavigate } from "react-router-dom";
import { WidgetCard } from "@/components/dashboard/WidgetCard";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { ErrorState } from "@/components/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { VirtualList } from "@/components/ui/VirtualList";
import { formatNumber } from "@/utils/dashboard";
import type { Farm } from "@/types/dashboard";

type FarmWidgetProps = {
  farms?: Farm[];
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
};

export function FarmWidget({
  farms = [],
  isLoading,
  isError,
  onRetry,
}: FarmWidgetProps) {
  const navigate = useNavigate();
  return (
    <WidgetCard
      title="Farms"
      subtitle="Quick view of your registered farms"
      action={
        <Link
          to="/farms"
          className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
        >
          View all
        </Link>
      }
    >
      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : isError ? (
        <ErrorState title="Could not load farms" onRetry={onRetry} />
      ) : farms.length === 0 ? (
        <EmptyState
          title="No farms yet"
          description="Create a farm to unlock weather and crop insights."
          actionLabel="Manage farms"
          onAction={() => navigate("/farms")}
        />
      ) : (
        <VirtualList
          items={farms}
          height={Math.min(360, farms.length * 88)}
          estimateSize={88}
          getItemKey={(farm) => farm.id}
          renderItem={(farm) => (
            <div className="px-0.5 pb-2">
              <div className="rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900 dark:text-white">
                      {farm.name}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {farm.location}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <StatusBadge status={farm.soilType} />
                      <span className="text-xs text-slate-500">
                        {formatNumber(farm.areaAcres, 1)} acres ·{" "}
                        {farm._count.crops} crops
                      </span>
                    </div>
                  </div>
                  <Link
                    to="/farms"
                    className="shrink-0 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                  >
                    Open
                  </Link>
                </div>
              </div>
            </div>
          )}
        />
      )}
    </WidgetCard>
  );
}
