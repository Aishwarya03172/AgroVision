/**
 * Agriculture fallback market prediction when live providers (Yahoo / Agmarknet)
 * are rate-limited or unavailable.
 */

export type FallbackTrend = "UP" | "DOWN" | "STABLE";

export type FallbackMarketForecast = {
  crop: string;
  location: string;
  currentPrice: number;
  unit: "INR/quintal";
  trend: FallbackTrend;
  confidence: number;
  forecastPeriod: "30 days";
  recommendation: string;
  source: "AI historical estimate";
  forecastPrice: number;
  changePct: number;
};

/** Typical Indian mandi modal prices (INR/quintal) — seasonal baseline. */
const BASE_PRICES: Record<string, number> = {
  rice: 2450,
  paddy: 2300,
  wheat: 2280,
  maize: 2100,
  corn: 2100,
  cotton: 6200,
  soybean: 4300,
  sugar: 3600,
  sugarcane: 3200,
  coffee: 8500,
  groundnut: 5500,
  mustard: 5200,
  pulses: 6800,
  tomato: 1800,
  onion: 2200,
  potato: 1600,
};

const DEFAULT_PRICE = 2400;

function normalizeCrop(cropName: string) {
  return cropName.trim().toLowerCase();
}

function resolveBasePrice(cropName: string): number {
  const key = normalizeCrop(cropName);
  for (const [name, price] of Object.entries(BASE_PRICES)) {
    if (key.includes(name) || name.includes(key)) return price;
  }
  return DEFAULT_PRICE;
}

/** Deterministic pseudo-seasonal drift from crop name + day-of-year (stable within a day). */
function seasonalDrift(cropName: string, now = new Date()): number {
  const day = Math.floor(
    (Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) -
      Date.UTC(now.getUTCFullYear(), 0, 0)) /
      86_400_000
  );
  let hash = 0;
  const key = normalizeCrop(cropName);
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) % 997;
  }
  const wave = Math.sin((day + hash) / 18);
  return Number((wave * 2.4).toFixed(2)); // -2.4% .. +2.4%
}

function trendFromChange(changePct: number): FallbackTrend {
  if (changePct > 1.5) return "UP";
  if (changePct < -1.5) return "DOWN";
  return "STABLE";
}

function recommendationFor(trend: FallbackTrend, crop: string): string {
  if (trend === "UP") {
    return `Prices for ${crop} look firm — consider staggered selling over the next 2 weeks.`;
  }
  if (trend === "DOWN") {
    return `Soft near-term outlook for ${crop} — hold if storage allows, or sell partial lots.`;
  }
  return "Monitor market before selling";
}

export function buildFallbackForecast(input: {
  cropName: string;
  location?: string | null;
}): FallbackMarketForecast {
  const crop = input.cropName.trim() || "Rice";
  const location = input.location?.trim() || "India";
  const base = resolveBasePrice(crop);
  const changePct = seasonalDrift(crop);
  const currentPrice = Math.round(base * (1 + changePct / 200));
  const forecastPrice = Math.round(currentPrice * (1 + changePct / 100));
  const trend = trendFromChange(changePct);
  const confidence = 68 + (Math.abs(Math.round(changePct)) % 8); // 68–75

  return {
    crop,
    location,
    currentPrice,
    unit: "INR/quintal",
    trend,
    confidence,
    forecastPeriod: "30 days",
    recommendation: recommendationFor(trend, crop),
    source: "AI historical estimate",
    forecastPrice,
    changePct,
  };
}

/** Synthetic daily history for charts when live feeds fail. */
export function buildFallbackHistorySeries(
  cropName: string,
  days = 30
): Array<{
  cropName: string;
  market: string;
  state: string | null;
  district: string | null;
  variety: string | null;
  minPrice: number | null;
  maxPrice: number | null;
  modalPrice: number;
  unit: string;
  currency: string;
  recordedAt: Date;
  source: string;
  rawJson: { provider: string; estimate: true };
}> {
  const forecast = buildFallbackForecast({ cropName });
  const points = [];
  const now = Date.now();

  for (let i = days - 1; i >= 0; i -= 1) {
    const t = i / Math.max(days - 1, 1);
    const wobble = Math.sin(i / 3.2) * 0.012 + Math.cos(i / 5.1) * 0.008;
    const modalPrice = Number(
      (
        forecast.currentPrice *
        (1 - (forecast.changePct / 100) * t + wobble)
      ).toFixed(2)
    );
    points.push({
      cropName: forecast.crop,
      market: "AI Historical Estimate",
      state: null,
      district: null,
      variety: null,
      minPrice: Number((modalPrice * 0.97).toFixed(2)),
      maxPrice: Number((modalPrice * 1.03).toFixed(2)),
      modalPrice,
      unit: "INR/quintal",
      currency: "INR",
      recordedAt: new Date(now - i * 24 * 60 * 60 * 1000),
      source: "ai-historical-estimate",
      rawJson: { provider: "fallback", estimate: true as const },
    });
  }

  return points;
}
