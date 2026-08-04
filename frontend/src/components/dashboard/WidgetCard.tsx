import type { ReactNode } from "react";
import { cn } from "@/utils";

type WidgetCardProps = {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function WidgetCard({
  title,
  subtitle,
  action,
  children,
  className,
}: WidgetCardProps) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-emerald-900/10 bg-white p-4 shadow-sm dark:border-emerald-100/10 dark:bg-slate-900",
        className
      )}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold tracking-wide text-slate-900 dark:text-slate-100">
            {title}
          </h2>
          {subtitle ? (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
