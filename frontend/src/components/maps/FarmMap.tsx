import { lazy, Suspense } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import type { LatLngExpression } from "leaflet";

const LeafletMap = lazy(() => import("./LeafletMapInner"));

type FarmMapProps = {
  center: LatLngExpression;
  zoom?: number;
  className?: string;
};

/** Leaflet is code-split — only loads when a map is rendered. */
export function FarmMap(props: FarmMapProps) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full rounded-2xl" />}>
      <LeafletMap {...props} />
    </Suspense>
  );
}
