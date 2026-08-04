import { WidgetCard } from "@/components/dashboard/WidgetCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { VirtualList } from "@/components/ui/VirtualList";
import { formatDateTime } from "@/utils/dashboard";
import { cn } from "@/lib/cn";
import type { DashboardAlert } from "@/types/dashboard";

type NotificationWidgetProps = {
  alerts: DashboardAlert[];
};

const severityClass = {
  critical:
    "border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/40",
  warning:
    "border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40",
  info: "border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/50",
};

export function NotificationWidget({ alerts }: NotificationWidgetProps) {
  const unread = alerts.filter((a) => a.unread).length;
  const critical = alerts.filter((a) => a.severity === "critical").length;

  return (
    <WidgetCard
      title="Alerts & Notifications"
      subtitle={`${unread} unread · ${critical} critical · derived from live modules`}
    >
      {alerts.length === 0 ? (
        <EmptyState title="No critical alerts right now" />
      ) : (
        <VirtualList
          items={alerts}
          height={Math.min(360, alerts.length * 96)}
          estimateSize={96}
          getItemKey={(alert) => alert.id}
          renderItem={(alert) => (
            <div className="px-0.5 pb-2">
              <div
                className={cn(
                  "rounded-xl border p-3",
                  severityClass[alert.severity]
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {alert.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                      {alert.message}
                    </p>
                  </div>
                  {alert.unread ? (
                    <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-emerald-600" />
                  ) : null}
                </div>
                <p className="mt-2 text-[11px] uppercase tracking-wide text-slate-500">
                  {alert.type} · {formatDateTime(alert.createdAt)}
                </p>
              </div>
            </div>
          )}
        />
      )}
    </WidgetCard>
  );
}
