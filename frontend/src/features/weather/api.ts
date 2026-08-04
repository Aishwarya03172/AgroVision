import { api } from "@/lib/http";
import type { ApiSuccess } from "@/types";
import type { CurrentWeather, ForecastDay } from "@/types/dashboard";

export const weatherApi = {
  current(farmId: string, options?: { refresh?: boolean }) {
    return api.get<ApiSuccess<CurrentWeather>>("/weather/current", {
      params: {
        farmId,
        refresh: options?.refresh ? "true" : undefined,
      },
    });
  },
  forecast(farmId: string, options?: { refresh?: boolean }) {
    return api.get<ApiSuccess<ForecastDay[]>>("/weather/forecast", {
      params: {
        farmId,
        refresh: options?.refresh ? "true" : undefined,
      },
    });
  },
};
