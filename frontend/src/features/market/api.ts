import { api } from "@/lib/http";
import type { ApiSuccess } from "@/types";
import type {
  MarketHistory,
  MarketPredictions,
  MarketPrice,
} from "@/types/dashboard";

export const marketApi = {
  prices(params?: { cropName?: string; state?: string; limit?: number }) {
    return api.get<ApiSuccess<MarketPrice[]> & { meta?: { crops: string[] } }>(
      "/market/prices",
      { params }
    );
  },
  history(params?: {
    cropName?: string;
    market?: string;
    days?: number;
    refresh?: boolean;
  }) {
    return api.get<ApiSuccess<MarketHistory>>("/market/history", {
      params: {
        ...params,
        refresh: params?.refresh ? "true" : undefined,
      },
    });
  },
  predictions(params?: { cropName?: string; farmId?: string }) {
    return api.get<ApiSuccess<MarketPredictions>>("/market/predictions", {
      params,
    });
  },
};
