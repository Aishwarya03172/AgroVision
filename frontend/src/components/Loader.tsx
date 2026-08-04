import { Loader2 } from "lucide-react";
import { cn } from "@/utils";

type LoaderProps = {
  label?: string;
  fullPage?: boolean;
  className?: string;
};

export function Loader({
  label = "Loading…",
  fullPage = false,
  className,
}: LoaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 text-slate-600",
        fullPage && "min-h-screen",
        className
      )}
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-8 w-8 animate-spin text-emerald-700" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
