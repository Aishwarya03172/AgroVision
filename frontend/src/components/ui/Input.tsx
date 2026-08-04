import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  invalid?: boolean;
};

export function Input({ className, invalid, ...props }: InputProps) {
  return (
    <input
      className={cn(
        "w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-2 dark:bg-slate-950 dark:text-slate-100",
        invalid
          ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/30"
          : "border-slate-200 focus:border-emerald-600 focus:ring-emerald-600/30 dark:border-slate-700",
        className
      )}
      {...props}
    />
  );
}
