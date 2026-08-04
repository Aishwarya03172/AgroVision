import { AppError } from "../../utils/app-error";

/** Yahoo Finance futures symbols used as live reference when Agmarknet key is unset. */
const CROP_SYMBOLS: Record<
  string,
  {
    symbol: string;
    /** Convert Yahoo quote → approximate INR per quintal */
    toInrPerQuintal: (yahooPrice: number, usdInr: number) => number;
    marketLabel: string;
  }
> = {
  wheat: {
    symbol: "ZW=F",
    // USX (cents/bushel); 1 bushel wheat ≈ 27.216 kg
    toInrPerQuintal: (price, usdInr) =>
      ((price / 100) * usdInr * 100) / 27.216,
    marketLabel: "CBOT Wheat Futures (ref.)",
  },
  rice: {
    symbol: "ZR=F",
    toInrPerQuintal: (price, usdInr) =>
      ((price / 100) * usdInr * 100) / 20.412,
    marketLabel: "CBOT Rough Rice Futures (ref.)",
  },
  maize: {
    symbol: "ZC=F",
    toInrPerQuintal: (price, usdInr) =>
      ((price / 100) * usdInr * 100) / 25.401,
    marketLabel: "CBOT Corn Futures (ref.)",
  },
  corn: {
    symbol: "ZC=F",
    toInrPerQuintal: (price, usdInr) =>
      ((price / 100) * usdInr * 100) / 25.401,
    marketLabel: "CBOT Corn Futures (ref.)",
  },
  soybean: {
    symbol: "ZS=F",
    toInrPerQuintal: (price, usdInr) =>
      ((price / 100) * usdInr * 100) / 27.216,
    marketLabel: "CBOT Soybean Futures (ref.)",
  },
  cotton: {
    symbol: "CT=F",
    // USX cents/lb; 1 quintal = 220.462 lb
    toInrPerQuintal: (price, usdInr) => (price / 100) * usdInr * 220.462,
    marketLabel: "ICE Cotton Futures (ref.)",
  },
  sugar: {
    symbol: "SB=F",
    toInrPerQuintal: (price, usdInr) => (price / 100) * usdInr * 220.462,
    marketLabel: "ICE Sugar Futures (ref.)",
  },
  coffee: {
    symbol: "KC=F",
    toInrPerQuintal: (price, usdInr) => (price / 100) * usdInr * 220.462,
    marketLabel: "ICE Coffee Futures (ref.)",
  },
};

export const SUPPORTED_REFERENCE_CROPS = Object.keys(CROP_SYMBOLS);

const FETCH_TIMEOUT_MS = 8_000;

function normalizeCrop(cropName: string) {
  return cropName.trim().toLowerCase();
}

async function fetchWithTimeout(url: string, init?: RequestInit) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new AppError(504, "Yahoo Finance request timed out");
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchUsdInr(): Promise<number> {
  try {
    const fxRes = await fetchWithTimeout(
      "https://api.frankfurter.app/latest?from=USD&to=INR",
      { headers: { Accept: "application/json" } }
    );
    if (fxRes.ok) {
      const fx = (await fxRes.json()) as { rates?: { INR?: number } };
      if (fx.rates?.INR) return fx.rates.INR;
    }
  } catch {
    // fall through to Yahoo INR=X
  }

  const yahooFx = await fetchWithTimeout(
    "https://query1.finance.yahoo.com/v8/finance/chart/INR=X?interval=1d&range=5d",
    { headers: { Accept: "application/json", "User-Agent": "AgroVisionAI/1.0" } }
  );
  if (yahooFx.status === 429) {
    throw new AppError(429, "Yahoo Finance rate limited");
  }
  if (!yahooFx.ok) {
    throw new AppError(502, "Failed to fetch USD/INR exchange rate");
  }
  const payload = (await yahooFx.json()) as {
    chart?: { result?: Array<{ meta?: { regularMarketPrice?: number } }> };
  };
  const rate = payload.chart?.result?.[0]?.meta?.regularMarketPrice;
  if (!rate) throw new AppError(502, "USD/INR rate unavailable");
  return rate;
}

type YahooChart = {
  chart?: {
    result?: Array<{
      meta?: { regularMarketPrice?: number; currency?: string };
      timestamp?: number[];
      indicators?: { quote?: Array<{ close?: Array<number | null> }> };
    }>;
    error?: unknown;
  };
};

export const yahooCommodityProvider = {
  supports(cropName: string) {
    return Boolean(CROP_SYMBOLS[normalizeCrop(cropName)]);
  },

  async fetchHistory(cropName: string, range = "1mo") {
    const config = CROP_SYMBOLS[normalizeCrop(cropName)];
    if (!config) {
      throw new AppError(
        400,
        `No live reference market feed for "${cropName}". Configure MARKET_API_KEY for Agmarknet, or choose: ${SUPPORTED_REFERENCE_CROPS.join(", ")}`
      );
    }

    const [usdInr, chartRes] = await Promise.all([
      fetchUsdInr(),
      fetchWithTimeout(
        `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
          config.symbol
        )}?interval=1d&range=${encodeURIComponent(range)}`,
        {
          headers: {
            Accept: "application/json",
            "User-Agent": "AgroVisionAI/1.0",
          },
        }
      ),
    ]);

    if (chartRes.status === 429) {
      throw new AppError(429, "Yahoo Finance rate limited");
    }
    if (!chartRes.ok) {
      throw new AppError(502, `Yahoo Finance request failed (${chartRes.status})`);
    }

    const payload = (await chartRes.json()) as YahooChart;
    const result = payload.chart?.result?.[0];
    if (!result?.timestamp?.length) {
      throw new AppError(502, "Yahoo Finance returned no price history");
    }

    const closes = result.indicators?.quote?.[0]?.close ?? [];
    const points = result.timestamp
      .map((ts, index) => {
        const close = closes[index];
        if (close == null || !Number.isFinite(close)) return null;
        const modalPrice = Number(
          config.toInrPerQuintal(close, usdInr).toFixed(2)
        );
        return {
          cropName: cropName.trim(),
          market: config.marketLabel,
          state: null as string | null,
          district: null as string | null,
          variety: config.symbol,
          minPrice: null as number | null,
          maxPrice: null as number | null,
          modalPrice,
          unit: "INR/quintal",
          currency: "INR",
          recordedAt: new Date(ts * 1000),
          source: "yahoo-finance",
          rawJson: {
            symbol: config.symbol,
            yahooClose: close,
            usdInr,
            quoteCurrency: result.meta?.currency ?? null,
          },
        };
      })
      .filter((item): item is NonNullable<typeof item> => item != null);

    if (!points.length) {
      throw new AppError(502, "Yahoo Finance history had no usable closes");
    }

    return points;
  },

  async fetchLatest(cropName: string) {
    const history = await this.fetchHistory(cropName, "5d");
    return history[history.length - 1];
  },
};
