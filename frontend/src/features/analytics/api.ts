import { api } from "@/lib/http";
import type { ApiSuccess } from "@/types";
import type {
  AnalyticsDashboard,
  AnalyticsOverview,
} from "@/types/dashboard";

export const analyticsApi = {
  overview() {
    return api.get<ApiSuccess<AnalyticsOverview>>("/analytics/overview");
  },
  dashboard() {
    return api.get<ApiSuccess<AnalyticsDashboard>>("/analytics/dashboard");
  },
};
