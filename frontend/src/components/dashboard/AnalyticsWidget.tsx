import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { WidgetCard } from "@/components/dashboard/WidgetCard";
import { ErrorState } from "@/components/ErrorState";
import { Skeleton } from "@/components/dashboard/DashboardSkeleton";
import type { AnalyticsDashboard } from "@/types/dashboard";

type AnalyticsWidgetProps = {
  analytics?: AnalyticsDashboard;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
};

export function AnalyticsWidget({
  analytics,
  isLoading,
  isError,
  onRetry,
}: AnalyticsWidgetProps) {
  const disease = analytics?.charts.diseaseTrend ?? [];
  const weather = analytics?.charts.weatherTrend ?? [];
  const crops = analytics?.charts.cropDistribution ?? [];
  const irrigation = analytics?.charts.irrigationTrend ?? [];

  // Proxy "expense / activity intensity" with irrigation task counts (no expense API).
  const activitySeries = irrigation.map((row, i) => ({
    date: row.date,
    irrigation: row.count,
    disease: disease[i]?.count ?? 0,
  }));

  return (
    <WidgetCard
      title="Analytics"
      subtitle="Yield proxy · disease frequency · weather impact"
    >
      {isLoading ? (
        <Skeleton className="h-72 w-full" />
      ) : isError ? (
        <ErrorState title="Analytics unavailable" onRetry={onRetry} />
      ) : !analytics ? (
        <p className="text-sm text-slate-500">No analytics yet.</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Crop distribution (yield mix proxy)
            </p>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={crops}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} width={32} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#059669" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Disease frequency vs irrigation activity
            </p>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={activitySeries}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="date" hide />
                  <YAxis allowDecimals={false} width={32} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="disease"
                    stroke="#e11d48"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="irrigation"
                    stroke="#7c3aed"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-2">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Weather impact (avg temp & rainfall)
            </p>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weather}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="date" hide />
                  <YAxis yAxisId="left" width={36} tick={{ fontSize: 11 }} />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    width={36}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip />
                  <Legend />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="avgTempC"
                    name="Temp °C"
                    stroke="#0284c7"
                    strokeWidth={2}
                    dot={false}
                    connectNulls
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="rainfallMm"
                    name="Rain mm"
                    stroke="#0f766e"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </WidgetCard>
  );
}
