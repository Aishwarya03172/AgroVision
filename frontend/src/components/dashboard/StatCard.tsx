import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/utils";

type StatCardProps = {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  tone?: "emerald" | "sky" | "amber" | "rose" | "violet" | "slate";
  loading?: boolean;
  to?: string;
};

const tones = {
  emerald: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
  sky: "bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300",
  amber: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
  rose: "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300",
  violet: "bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300",
  slate: "bg-slate-50 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "emerald",
  loading,
  to,
}: StatCardProps) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {label}
          </p>
          {loading ? (
            <div className="mt-2 h-7 w-16 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
          ) : (
            <p className="mt-1 truncate text-2xl font-bold text-slate-900 dark:text-white">
              {value}
            </p>
          )}
          {hint ? (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>
          ) : null}
        </div>
        <div className={cn("rounded-xl p-2.5", tones[tone])}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </>
  );

  const className = cn(
    "rounded-2xl border border-emerald-900/10 bg-white p-4 shadow-sm dark:border-emerald-100/10 dark:bg-slate-900",
    to &&
      "transition hover:border-emerald-600/30 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
  );

  if (to) {
    return (
      <Link to={to} className={className}>
        {content}
      </Link>
    );
  }

  return <div className={className}>{content}</div>;
}
