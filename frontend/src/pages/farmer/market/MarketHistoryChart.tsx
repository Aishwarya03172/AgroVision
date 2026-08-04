import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatNumber } from "@/utils/dashboard";

type SeriesPoint = {
  date: string;
  modalPrice: number;
};

export function MarketHistoryChart({ series }: { series: SeriesPoint[] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={series}>
          <defs>
            <linearGradient id="marketPageFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#059669" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#059669" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11 }}
            minTickGap={24}
          />
          <YAxis
            width={52}
            tick={{ fontSize: 11 }}
            tickFormatter={(v: number) => `${Math.round(v)}`}
          />
          <Tooltip
            formatter={(value) => [
              `₹${formatNumber(Number(value), 0)}`,
              "Modal",
            ]}
          />
          <Area
            type="monotone"
            dataKey="modalPrice"
            stroke="#059669"
            fill="url(#marketPageFill)"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
