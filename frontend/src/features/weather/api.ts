import { api } from "@/lib/http";
import type { ApiSuccess } from "@/types";
import type { CurrentWeather, ForecastDay } from "@/types/dashboard";

export const weatherApi = {
  current(farmId: string) {
    return api.get<ApiSuccess<CurrentWeather>>("/weather/current", {
      params: { farmId },
    });
  },
  forecast(farmId: string) {
    return api.get<ApiSuccess<ForecastDay[]>>("/weather/forecast", {
      params: { farmId },
    });
  },
};
