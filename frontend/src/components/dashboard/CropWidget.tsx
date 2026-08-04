import { Link, useNavigate } from "react-router-dom";
import { WidgetCard } from "@/components/dashboard/WidgetCard";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { ErrorState } from "@/components/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { VirtualList } from "@/components/ui/VirtualList";
import { formatDate } from "@/utils/dashboard";
import type { Crop } from "@/types/dashboard";

type CropWidgetProps = {
  crops?: Crop[];
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
};

export function CropWidget({
  crops = [],
  isLoading,
  isError,
  onRetry,
}: CropWidgetProps) {
  const navigate = useNavigate();
  const active = crops.filter(
    (c) => c.status === "PLANTED" || c.status === "GROWING"
  );

  return (
    <WidgetCard
      title="Crops"
      subtitle={`${active.length} active · ${crops.length} total`}
      action={
        <Link
          to="/crops"
          className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
        >
          View all
        </Link>
      }
    >
      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : isError ? (
        <ErrorState title="Could not load crops" onRetry={onRetry} />
      ) : crops.length === 0 ? (
        <EmptyState
          title="No crops registered yet"
          description="Add a crop to a farm to start tracking."
          actionLabel="Manage crops"
          onAction={() => navigate("/crops")}
        />
      ) : (
        <VirtualList
          items={crops}
          height={Math.min(360, crops.length * 76)}
          estimateSize={76}
          getItemKey={(crop) => crop.id}
          renderItem={(crop) => (
            <div className="px-0.5 pb-2">
              <Link
                to="/crops"
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-emerald-600/30 dark:border-slate-800"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900 dark:text-white">
                    {crop.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {crop.farm.name} · Harvest{" "}
                    {crop.expectedHarvestDate
                      ? formatDate(crop.expectedHarvestDate)
                      : "TBD"}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusBadge status={crop.status} />
                  <StatusBadge status={crop.season} />
                </div>
              </Link>
            </div>
          )}
        />
      )}
    </WidgetCard>
  );
}
