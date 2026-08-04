import {
  Sprout,
  Leaf,
  Droplets,
  Bug,
  TrendingUp,
  CloudSun,
  Landmark,
  Bell,
} from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { formatNumber } from "@/utils/dashboard";
import type { AnalyticsOverview } from "@/types/dashboard";
import type { MarketHistory } from "@/types/dashboard";

type SummaryCardsProps = {
  overview?: AnalyticsOverview;
  schemeCount?: number;
  unreadAlerts?: number;
  marketHistory?: MarketHistory | null;
  weatherTemp?: number | null;
  loading?: boolean;
};

export function SummaryCards({
  overview,
  schemeCount = 0,
  unreadAlerts = 0,
  marketHistory,
  weatherTemp,
  loading,
}: SummaryCardsProps) {
  const trendHint = marketHistory
    ? `${marketHistory.trend} ${marketHistory.changePct >= 0 ? "+" : ""}${marketHistory.changePct.toFixed(1)}%`
    : "—";

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Total Farms"
        value={overview ? formatNumber(overview.totalFarms) : "—"}
        icon={Sprout}
        tone="emerald"
        loading={loading}
        to="/farms"
      />
      <StatCard
        label="Active Crops"
        value={overview ? formatNumber(overview.activeCrops) : "—"}
        icon={Leaf}
        tone="sky"
        loading={loading}
        to="/crops"
      />
      <StatCard
        label="Upcoming Irrigation"
        value={overview ? formatNumber(overview.upcomingIrrigation) : "—"}
        hint="Next 7 days"
        icon={Droplets}
        tone="violet"
        loading={loading}
      />
      <StatCard
        label="Disease Alerts"
        value={overview ? formatNumber(overview.diseaseAlerts) : "—"}
        hint="Last 30 days"
        icon={Bug}
        tone="rose"
        loading={loading}
      />
      <StatCard
        label="Market Trend"
        value={marketHistory?.cropName ?? "Wheat"}
        hint={trendHint}
        icon={TrendingUp}
        tone="amber"
        loading={loading}
        to="/market"
      />
      <StatCard
        label="Weather Today"
        value={
          weatherTemp != null ? `${formatNumber(weatherTemp, 1)}°C` : "—"
        }
        icon={CloudSun}
        tone="sky"
        loading={loading}
        to="/weather"
      />
      <StatCard
        label="Govt Schemes"
        value={formatNumber(schemeCount)}
        hint="Available listings"
        icon={Landmark}
        tone="emerald"
        loading={loading}
        to="/schemes"
      />
      <StatCard
        label="Unread Alerts"
        value={formatNumber(unreadAlerts)}
        hint="Operational alerts"
        icon={Bell}
        tone="rose"
        loading={loading}
      />
    </div>
  );
}
