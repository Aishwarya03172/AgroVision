import type { QueryClient } from "@tanstack/react-query";
import { farmKeys } from "@/features/farm/keys";
import { cropKeys } from "@/features/crop/keys";
import { weatherKeys } from "@/features/weather/keys";
import { marketKeys } from "@/features/market/keys";
import { schemeKeys } from "@/features/schemes/keys";
import { analyticsKeys } from "@/features/analytics/keys";
import { irrigationKeys } from "@/features/irrigation/keys";
import { diseaseKeys } from "@/features/disease/keys";
import { aiKeys } from "@/features/ai/keys";

/** Invalidate only the query families affected by a mutation. */
export const invalidate = {
  farms: (qc: QueryClient) => qc.invalidateQueries({ queryKey: farmKeys.all }),
  crops: (qc: QueryClient) => qc.invalidateQueries({ queryKey: cropKeys.all }),
  weather: (qc: QueryClient, farmId?: string) =>
    farmId
      ? Promise.all([
          qc.invalidateQueries({ queryKey: weatherKeys.current(farmId) }),
          qc.invalidateQueries({ queryKey: weatherKeys.forecast(farmId) }),
        ])
      : qc.invalidateQueries({ queryKey: weatherKeys.all }),
  market: (qc: QueryClient) =>
    qc.invalidateQueries({ queryKey: marketKeys.all }),
  schemes: (qc: QueryClient) =>
    qc.invalidateQueries({ queryKey: schemeKeys.all }),
  analytics: (qc: QueryClient) =>
    qc.invalidateQueries({ queryKey: analyticsKeys.all }),
  irrigation: (qc: QueryClient) =>
    qc.invalidateQueries({ queryKey: irrigationKeys.all }),
  disease: (qc: QueryClient) =>
    qc.invalidateQueries({ queryKey: diseaseKeys.all }),
  ai: (qc: QueryClient) => qc.invalidateQueries({ queryKey: aiKeys.all }),
  /** Typical farm write: farms + analytics (+ weather if coords changed). */
  afterFarmMutation: (qc: QueryClient, farmId?: string) =>
    Promise.all([
      invalidate.farms(qc),
      invalidate.analytics(qc),
      farmId ? invalidate.weather(qc, farmId) : Promise.resolve(),
    ]),
  /** Crop write: crops + analytics + farms (for `_count.crops`). */
  afterCropMutation: (qc: QueryClient) =>
    Promise.all([
      invalidate.crops(qc),
      invalidate.analytics(qc),
      invalidate.farms(qc),
    ]),
};
