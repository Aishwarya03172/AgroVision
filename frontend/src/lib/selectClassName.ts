import { cn } from "@/lib/cn";

/** Shared native select styling (matches Input). */
export const selectClassName = cn(
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition",
  "focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/30",
  "dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
);
