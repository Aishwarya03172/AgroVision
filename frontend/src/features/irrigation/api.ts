import { api } from "@/lib/http";
import type { ApiSuccess } from "@/types";
import type { IrrigationDashboard, IrrigationItem } from "@/types/dashboard";

export const irrigationApi = {
  list(params?: { farmId?: string; status?: string }) {
    return api.get<ApiSuccess<IrrigationItem[]>>("/irrigation", { params });
  },
  dashboard(farmId?: string) {
    return api.get<ApiSuccess<IrrigationDashboard>>("/irrigation", {
      params: {
        grouped: "true",
        ...(farmId ? { farmId } : {}),
      },
    });
  },
};
