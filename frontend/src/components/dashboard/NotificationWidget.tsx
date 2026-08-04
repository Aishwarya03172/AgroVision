import {
  Activity,
  Bell,
  CheckCheck,
  CloudRain,
  Leaf,
  LineChart,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import { WidgetCard } from "@/components/dashboard/WidgetCard";
import { ErrorState } from "@/components/ErrorState";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/dashboard/DashboardSkeleton";
import { formatDateTime } from "@/utils/dashboard";
import { cn } from "@/lib/cn";
import type { SmartAlert, AlertSeverity } from "@/features/alerts/api";

type NotificationWidgetProps = {
  alerts?: SmartAlert[];
  unreadCount?: number;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onMarkRead?: (id: string) => void;
  onClearAll?: () => void;
  markingId?: string | null;
  clearing?: boolean;
};

const severityClass: Record<AlertSeverity, string> = {
  CRITICAL:
    "border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/40",
  WARNING:
    "border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40",
  INFO: "border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/50",
};

const severityBadge: Record<AlertSeverity, string> = {
  CRITICAL: "bg-rose-600 text-white",
  WARNING: "bg-amber-500 text-white",
  INFO: "bg-slate-500 text-white",
};

function alertIcon(type: string) {
  switch (type) {
    case "WEATHER":
      return CloudRain;
    case "MARKET":
      return LineChart;
    case "DISEASE":
      return ShieldAlert;
    case "YIELD":
      return Leaf;
    case "HEALTH":
      return Activity;
    case "CROP_RECOMMENDATION":
      return Sparkles;
    default:
      return Bell;
  }
}

export function NotificationWidget({
  alerts = [],
  unreadCount,
  isLoading,
  isError,
  onRetry,
  onMarkRead,
  onClearAll,
  markingId,
  clearing,
}: NotificationWidgetProps) {
  const unread = unreadCount ?? alerts.filter((a) => !a.read).length;

  return (
    <WidgetCard
      title="Alerts & Notifications"
      subtitle={`${unread} unread · auto-refresh 60s`}
      action={
        alerts.length > 0 ? (
          <button
            type="button"
            onClick={onClearAll}
            disabled={clearing}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-rose-700 disabled:opacity-50 dark:text-slate-300 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear all
          </button>
        ) : null
      }
    >
      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : isError && alerts.length === 0 ? (
        <ErrorState
          title="Alerts unavailable"
          message="Could not load smart alerts."
          onRetry={onRetry}
        />
      ) : alerts.length === 0 ? (
        <EmptyState title="No alerts right now" />
      ) : (
        <ul className="max-h-80 space-y-2 overflow-y-auto pr-1">
          {alerts.map((alert) => {
            const Icon = alertIcon(alert.type);
            return (
              <li
                key={alert.id}
                className={cn(
                  "rounded-xl border p-3",
                  severityClass[alert.severity],
                  alert.read && "opacity-70"
                )}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 rounded-lg bg-white/70 p-1.5 dark:bg-slate-900/50">
                    <Icon className="h-4 w-4 text-slate-700 dark:text-slate-200" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {alert.title}
                      </p>
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                          severityBadge[alert.severity]
                        )}
                      >
                        {alert.severity}
                      </span>
                      {!alert.read ? (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-600" />
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                      {alert.message}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <p className="text-[11px] uppercase tracking-wide text-slate-500">
                        {alert.type.replaceAll("_", " ")} ·{" "}
                        {formatDateTime(alert.createdAt)}
                      </p>
                      {!alert.read && onMarkRead ? (
                        <button
                          type="button"
                          onClick={() => onMarkRead(alert.id)}
                          disabled={markingId === alert.id}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline disabled:opacity-50 dark:text-emerald-400"
                        >
                          <CheckCheck className="h-3.5 w-3.5" />
                          Mark as read
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </WidgetCard>
  );
}
