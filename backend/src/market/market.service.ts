import { z } from "zod";
import { prisma } from "../config/database";
import { AppError } from "../utils/app-error";
import type { AuthUser } from "../types/auth";
import { detectSeason } from "../ai/recommendation.service";
import { geminiService } from "../ai/gemini.service";
import { weatherService } from "../weather/weather.service";
import { agmarknetProvider } from "./providers/agmarknet.provider";
import {
  SUPPORTED_REFERENCE_CROPS,
  yahooCommodityProvider,
} from "./providers/yahoo.provider";
import {
  CACHE_KEYS,
  CACHE_TTL,
  cacheService,
} from "../cache/cache.service";

const DEFAULT_CROPS = [
  "Wheat",
  "Rice",
  "Maize",
  "Cotton",
  "Soybean",
  "Sugar",
  "Coffee",
] as const;

function startOfUtcDay(date: Date) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
}

function endOfUtcDay(date: Date) {
  const start = startOfUtcDay(date);
  return new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
}

async function persistSnapshots(
  rows: Array<{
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
    rawJson: unknown;
  }>
) {
  const saved = [];
  for (const row of rows) {
    const dayStart = startOfUtcDay(row.recordedAt);
    const dayEnd = endOfUtcDay(row.recordedAt);

    const existing = await prisma.marketPrice.findFirst({
      where: {
        cropName: { equals: row.cropName, mode: "insensitive" },
        market: row.market,
        source: row.source,
        recordedAt: { gte: dayStart, lte: dayEnd },
      },
    });

    if (existing) {
      saved.push(
        await prisma.marketPrice.update({
          where: { id: existing.id },
          data: {
            state: row.state,
            district: row.district,
            variety: row.variety,
            minPrice: row.minPrice,
            maxPrice: row.maxPrice,
            modalPrice: row.modalPrice,
            unit: row.unit,
            currency: row.currency,
            recordedAt: row.recordedAt,
            rawJson: row.rawJson as object,
          },
        })
      );
    } else {
      saved.push(
        await prisma.marketPrice.create({
          data: {
            cropName: row.cropName,
            market: row.market,
            state: row.state,
            district: row.district,
            variety: row.variety,
            minPrice: row.minPrice,
            maxPrice: row.maxPrice,
            modalPrice: row.modalPrice,
            unit: row.unit,
            currency: row.currency,
            recordedAt: row.recordedAt,
            source: row.source,
            rawJson: row.rawJson as object,
          },
        })
      );
    }
  }
  return saved;
}

async function refreshFromProvider(cropName: string, state?: string) {
  if (agmarknetProvider.isConfigured()) {
    const live = await agmarknetProvider.fetchPrices({
      cropName,
      state,
      limit: 40,
    });
    if (!live.length) {
      throw new AppError(
        404,
        `No Agmarknet prices found for "${cropName}"${state ? ` in ${state}` : ""}`
      );
    }
    const saved = await persistSnapshots(live);
    await cacheService.invalidateMarketPrices(cropName);
    return saved;
  }

  if (yahooCommodityProvider.supports(cropName)) {
    const history = await yahooCommodityProvider.fetchHistory(cropName, "1mo");
    const saved = await persistSnapshots(history);
    await cacheService.invalidateMarketPrices(cropName);
    return saved;
  }

  throw new AppError(
    503,
    `Live market feed unavailable for "${cropName}". Set MARKET_API_KEY (data.gov.in Agmarknet) or choose: ${SUPPORTED_REFERENCE_CROPS.join(", ")}`
  );
}

const adviceSchema = z.object({
  action: z.enum(["SELL_NOW", "HOLD", "SELL_PARTIAL", "WAIT"]),
  confidence: z.coerce.number().min(0).max(100),
  summary: z.string().min(1),
  rationale: z.string().min(1),
  priceOutlook: z.string().min(1),
  risks: z.string().min(1),
  suggestedWindow: z.string().min(1),
});

export type MarketAdvice = z.infer<typeof adviceSchema>;

export const marketService = {
  supportedCrops() {
    return agmarknetProvider.isConfigured()
      ? [...DEFAULT_CROPS]
      : DEFAULT_CROPS.filter((crop) =>
          yahooCommodityProvider.supports(crop)
        );
  },

  async getPrices(input: {
    cropName?: string;
    state?: string;
    limit?: number;
  }) {
    const cropName = input.cropName?.trim() || "Wheat";
    const state = input.state?.trim() || "all";
    const limit = input.limit ?? 20;
    const cacheKey = CACHE_KEYS.marketPrices(cropName, state, limit);

    const cached = await cacheService.get<
      Awaited<ReturnType<typeof refreshFromProvider>>
    >(cacheKey);
    if (cached) return cached;

    const refreshed = await refreshFromProvider(
      cropName,
      state === "all" ? undefined : state
    );

    // Prefer latest calendar day snapshots for this crop
    const latestDay = refreshed
      .map((r) => r.recordedAt.getTime())
      .reduce((a, b) => Math.max(a, b), 0);

    const dayStart = startOfUtcDay(new Date(latestDay));
    const current = refreshed
      .filter((r) => r.recordedAt >= dayStart)
      .sort((a, b) => b.modalPrice - a.modalPrice)
      .slice(0, limit);

    const result = current.length
      ? current
      : refreshed.slice(-Math.min(refreshed.length, limit));

    await cacheService.set(cacheKey, result, CACHE_TTL.MARKET_PRICES);
    return result;
  },

  async getHistory(input: {
    cropName?: string;
    days?: number;
    market?: string;
    refresh?: boolean;
  }) {
    const cropName = input.cropName?.trim() || "Wheat";
    const days = Math.min(Math.max(input.days ?? 30, 7), 120);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    let rows = await prisma.marketPrice.findMany({
      where: {
        cropName: { equals: cropName, mode: "insensitive" },
        recordedAt: { gte: since },
        ...(input.market
          ? { market: { equals: input.market, mode: "insensitive" } }
          : {}),
      },
      orderBy: { recordedAt: "asc" },
    });

    if (rows.length < 5 || input.refresh) {
      await refreshFromProvider(cropName);
      rows = await prisma.marketPrice.findMany({
        where: {
          cropName: { equals: cropName, mode: "insensitive" },
          recordedAt: { gte: since },
          ...(input.market
            ? { market: { equals: input.market, mode: "insensitive" } }
            : {}),
        },
        orderBy: { recordedAt: "asc" },
      });
    }

    if (!rows.length) {
      throw new AppError(404, `No historical prices for "${cropName}"`);
    }

    // Aggregate by day (avg modal) for chart stability when many mandis
    const byDay = new Map<
      string,
      { date: string; modalPrice: number; minPrice: number; maxPrice: number; count: number; market: string; source: string }
    >();

    for (const row of rows) {
      const date = row.recordedAt.toISOString().slice(0, 10);
      const existing = byDay.get(date);
      if (!existing) {
        byDay.set(date, {
          date,
          modalPrice: row.modalPrice,
          minPrice: row.minPrice ?? row.modalPrice,
          maxPrice: row.maxPrice ?? row.modalPrice,
          count: 1,
          market: row.market,
          source: row.source,
        });
      } else {
        existing.modalPrice =
          (existing.modalPrice * existing.count + row.modalPrice) /
          (existing.count + 1);
        existing.minPrice = Math.min(
          existing.minPrice,
          row.minPrice ?? row.modalPrice
        );
        existing.maxPrice = Math.max(
          existing.maxPrice,
          row.maxPrice ?? row.modalPrice
        );
        existing.count += 1;
      }
    }

    const series = [...byDay.values()]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((point) => ({
        date: point.date,
        modalPrice: Number(point.modalPrice.toFixed(2)),
        minPrice: Number(point.minPrice.toFixed(2)),
        maxPrice: Number(point.maxPrice.toFixed(2)),
        market: point.market,
        source: point.source,
        samples: point.count,
      }));

    const first = series[0]?.modalPrice ?? 0;
    const last = series[series.length - 1]?.modalPrice ?? 0;
    const changePct =
      first > 0 ? Number((((last - first) / first) * 100).toFixed(2)) : 0;

    return {
      cropName,
      days,
      changePct,
      trend:
        changePct > 2 ? "UP" : changePct < -2 ? "DOWN" : ("FLAT" as const),
      series,
      points: rows,
    };
  },

  async getPredictions(input: {
    cropName?: string;
    farmId?: string;
    user: AuthUser;
  }) {
    const cropName = input.cropName?.trim() || "Wheat";
    const season = detectSeason();

    const [prices, history] = await Promise.all([
      this.getPrices({ cropName, limit: 8 }),
      this.getHistory({ cropName, days: 30 }),
    ]);

    if (!prices.length) {
      throw new AppError(404, `No current prices for "${cropName}"`);
    }

    const avgCurrent =
      prices.reduce((sum, p) => sum + p.modalPrice, 0) / prices.length;

    let weatherSummary:
      | {
          temperatureC: number;
          humidity: number;
          rainfallMm: number;
          condition: string;
          farmName?: string;
          location?: string;
        }
      | null = null;

    if (input.farmId) {
      try {
        const weather = await weatherService.getCurrent(input.farmId, input.user);
        weatherSummary = {
          temperatureC: weather.temperatureC,
          humidity: weather.humidity,
          rainfallMm: weather.rainfallMm,
          condition: weather.condition,
          farmName: weather.farmName,
          location: weather.location,
        };
      } catch {
        weatherSummary = null;
      }
    }

    if (!weatherSummary) {
      // Use latest stored weather record for any farm as environmental context
      const latestWeather = await prisma.weatherRecord.findFirst({
        orderBy: { recordedAt: "desc" },
        include: { farm: { select: { name: true, location: true } } },
      });
      if (latestWeather) {
        weatherSummary = {
          temperatureC: latestWeather.temperatureC,
          humidity: latestWeather.humidity,
          rainfallMm: latestWeather.rainfallMm,
          condition: latestWeather.condition,
          farmName: latestWeather.farm?.name,
          location: latestWeather.farm?.location,
        };
      }
    }

    const prompt = `You are an Indian agricultural market adviser helping a farmer decide when to sell.

Return ONLY valid JSON:
{
  "action": "SELL_NOW|HOLD|SELL_PARTIAL|WAIT",
  "confidence": 0-100,
  "summary": "short advice",
  "rationale": "why, citing price trend and conditions",
  "priceOutlook": "near-term price expectation",
  "risks": "key risks",
  "suggestedWindow": "when to sell"
}

Crop: ${cropName}
Season: ${season}
Current average modal price: ₹${avgCurrent.toFixed(2)} / quintal
Latest mandi samples: ${prices
      .slice(0, 5)
      .map(
        (p) =>
          `${p.market}${p.state ? `, ${p.state}` : ""} @ ₹${p.modalPrice} (${p.source})`
      )
      .join("; ")}
Historical trend (${history.days}d): ${history.trend} (${history.changePct}%)
Recent daily modals: ${history.series
      .slice(-10)
      .map((s) => `${s.date}:₹${s.modalPrice}`)
      .join(", ")}
Weather context: ${
      weatherSummary
        ? `${weatherSummary.condition}, ${weatherSummary.temperatureC}°C, humidity ${weatherSummary.humidity}%, rain ${weatherSummary.rainfallMm}mm${
            weatherSummary.location ? ` @ ${weatherSummary.location}` : ""
          }`
        : "unavailable"
    }

Rules:
- Be practical for Indian small/medium farmers.
- Do not invent exact future prices; give directional outlook.
- Consider harvest season pressure and weather disruption risk.
- JSON only.`;

    const raw = await geminiService.generateJson<unknown>(prompt);
    const parsed = adviceSchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError(
        502,
        `Gemini market advice JSON was invalid: ${parsed.error.errors
          .map((e) => e.message)
          .join(", ")}`
      );
    }

    return {
      cropName,
      season,
      generatedAt: new Date().toISOString(),
      currentAveragePrice: Number(avgCurrent.toFixed(2)),
      currency: "INR",
      unit: "INR/quintal",
      trend: history.trend,
      changePct: history.changePct,
      prices: prices.slice(0, 8),
      weather: weatherSummary,
      advice: parsed.data,
      source: prices[0]?.source ?? "unknown",
    };
  },
};
