import { env } from "../../config/env";
import { AppError } from "../../utils/app-error";

const AGMARKNET_RESOURCE_ID = "9ef84268-d588-465a-a308-a864a43d0070";
const DEFAULT_BASE =
  env.MARKET_API_BASE_URL?.trim() || "https://api.data.gov.in/resource";

export type AgmarknetRecord = {
  state?: string;
  district?: string;
  market?: string;
  commodity?: string;
  variety?: string;
  grade?: string;
  arrival_date?: string;
  min_price?: string | number;
  max_price?: string | number;
  modal_price?: string | number;
};

function toNumber(value: string | number | undefined): number | null {
  if (value == null || value === "") return null;
  const n = typeof value === "number" ? value : Number(String(value).replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

function parseArrivalDate(value?: string): Date {
  if (!value) return new Date();
  // Agmarknet often uses DD/MM/YYYY
  const m = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) {
    const [, dd, mm, yyyy] = m;
    return new Date(Date.UTC(Number(yyyy), Number(mm) - 1, Number(dd), 12));
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export const agmarknetProvider = {
  isConfigured() {
    return Boolean(env.MARKET_API_KEY?.trim());
  },

  async fetchPrices(input: {
    cropName?: string;
    state?: string;
    limit?: number;
  }): Promise<
    Array<{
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
      rawJson: AgmarknetRecord;
    }>
  > {
    const apiKey = env.MARKET_API_KEY?.trim();
    if (!apiKey) {
      throw new AppError(
        503,
        "Market API is not configured. Set MARKET_API_KEY (data.gov.in) in backend/.env"
      );
    }

    const params = new URLSearchParams({
      "api-key": apiKey,
      format: "json",
      limit: String(input.limit ?? 50),
      offset: "0",
    });

    if (input.cropName) {
      params.set("filters[commodity]", input.cropName);
    }
    if (input.state) {
      params.set("filters[state]", input.state);
    }

    const url = `${DEFAULT_BASE.replace(/\/$/, "")}/${AGMARKNET_RESOURCE_ID}?${params}`;
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      throw new AppError(
        502,
        `Agmarknet/data.gov.in request failed (${response.status})`
      );
    }

    const payload = (await response.json()) as {
      records?: AgmarknetRecord[];
      message?: string;
      error?: string;
    };

    if (payload.error || payload.message === "Key not authorised") {
      throw new AppError(
        401,
        `Invalid MARKET_API_KEY for data.gov.in: ${payload.error ?? payload.message}`
      );
    }

    const records = payload.records ?? [];
    return records
      .map((record) => {
        const modalPrice = toNumber(record.modal_price);
        const minPrice = toNumber(record.min_price);
        const maxPrice = toNumber(record.max_price);
        const price = modalPrice ?? minPrice ?? maxPrice;
        if (price == null) return null;
        return {
          cropName: record.commodity?.trim() || input.cropName || "Unknown",
          market: record.market?.trim() || "Unknown mandi",
          state: record.state?.trim() || null,
          district: record.district?.trim() || null,
          variety: record.variety?.trim() || null,
          minPrice,
          maxPrice,
          modalPrice: price,
          unit: "INR/quintal",
          currency: "INR",
          recordedAt: parseArrivalDate(record.arrival_date),
          source: "agmarknet",
          rawJson: record,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item != null);
  },
};
