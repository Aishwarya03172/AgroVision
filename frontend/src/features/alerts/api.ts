import { api } from "@/lib/http";
import type { ApiSuccess } from "@/types";

export type AlertSeverity = "INFO" | "WARNING" | "CRITICAL";

export type AlertType =
  | "WEATHER"
  | "MARKET"
  | "DISEASE"
  | "YIELD"
  | "HEALTH"
  | "CROP_RECOMMENDATION"
  | string;

export type SmartAlert = {
  id: string;
  type: AlertType;
  severity: AlertSeverity;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
};

export type AlertsResponse = {
  alerts: SmartAlert[];
  unreadCount: number;
};

export const alertsApi = {
  list(farmId?: string) {
    return api.get<ApiSuccess<AlertsResponse>>("/alerts", {
      params: farmId ? { farmId } : undefined,
    });
  },
  markRead(id: string) {
    return api.patch<ApiSuccess<{ id: string; read: boolean }>>(
      `/alerts/${encodeURIComponent(id)}/read`
    );
  },
  clearAll(farmId?: string) {
    return api.delete<ApiSuccess<{ cleared: number }>>("/alerts", {
      params: farmId ? { farmId } : undefined,
    });
  },
};
