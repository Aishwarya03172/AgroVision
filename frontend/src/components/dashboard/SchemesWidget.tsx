import { Link } from "react-router-dom";
import { WidgetCard } from "@/components/dashboard/WidgetCard";
import { ErrorState } from "@/components/ErrorState";
import { Skeleton } from "@/components/dashboard/DashboardSkeleton";
import type { Scheme } from "@/types/dashboard";

type SchemesWidgetProps = {
  schemes?: Scheme[];
  total?: number;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
};

export function SchemesWidget({
  schemes = [],
  total,
  isLoading,
  isError,
  onRetry,
}: SchemesWidgetProps) {
  return (
    <WidgetCard
      title="Government Schemes"
      subtitle={
        total != null
          ? `${total} schemes available · eligibility varies by state`
          : "Eligible support programs"
      }
      action={
        <Link
          to="/schemes"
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
        <ErrorState title="Could not load schemes" onRetry={onRetry} />
      ) : schemes.length === 0 ? (
        <p className="text-sm text-slate-500">No schemes found.</p>
      ) : (
        <ul className="space-y-2">
          {schemes.map((scheme) => (
            <li
              key={scheme.id}
              className="rounded-xl border border-slate-100 p-3 dark:border-slate-800"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900 dark:text-white">
                    {scheme.title}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                    {scheme.eligibility}
                  </p>
                  <p className="mt-1 text-[11px] uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                    {scheme.category} · {scheme.state}
                  </p>
                </div>
                {scheme.officialUrl ? (
                  <a
                    href={scheme.officialUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    Apply
                  </a>
                ) : (
                  <span className="shrink-0 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-400 dark:border-slate-700">
                    Info only
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  );
}
