import type { CurrentWeather, ForecastDay } from "./weather.service";

/** Resolve farm coordinates from stored values or known Indian locations. */
export const KNOWN_LOCATION_COORDS: Record<string, { lat: number; lon: number }> =
  {
    visakhapatnam: { lat: 17.6868, lon: 83.2185 },
    vizag: { lat: 17.6868, lon: 83.2185 },
    "vishakhapatnam": { lat: 17.6868, lon: 83.2185 },
    anand: { lat: 22.5645, lon: 72.9289 },
    gujarat: { lat: 22.2587, lon: 71.1924 },
    hyderabad: { lat: 17.385, lon: 78.4867 },
    delhi: { lat: 28.6139, lon: 77.209 },
    mumbai: { lat: 19.076, lon: 72.8777 },
    chennai: { lat: 13.0827, lon: 80.2707 },
    bangalore: { lat: 12.9716, lon: 77.5946 },
    bengaluru: { lat: 12.9716, lon: 77.5946 },
  };

/** Default coastal Andhra Pradesh farm coordinates (Visakhapatnam). */
export const DEFAULT_FARM_COORDS = { lat: 17.6868, lon: 83.2185 };

export function resolveFarmCoordinates(input: {
  latitude?: number | null;
  longitude?: number | null;
  location?: string | null;
}): { latitude: number; longitude: number; resolvedFrom: "farm" | "location" | "default" } {
  if (
    input.latitude != null &&
    input.longitude != null &&
    Number.isFinite(input.latitude) &&
    Number.isFinite(input.longitude)
  ) {
    return {
      latitude: input.latitude,
      longitude: input.longitude,
      resolvedFrom: "farm",
    };
  }

  const loc = (input.location ?? "").trim().toLowerCase();
  for (const [key, coords] of Object.entries(KNOWN_LOCATION_COORDS)) {
    if (loc.includes(key)) {
      return {
        latitude: coords.lat,
        longitude: coords.lon,
        resolvedFrom: "location",
      };
    }
  }

  return {
    latitude: DEFAULT_FARM_COORDS.lat,
    longitude: DEFAULT_FARM_COORDS.lon,
    resolvedFrom: "default",
  };
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

/** Climate-aware estimate for Indian coastal / inland farms. */
export function buildFallbackCurrent(input: {
  farmId: string;
  farmName: string;
  location: string;
  latitude: number;
  longitude: number;
  now?: Date;
}): CurrentWeather {
  const now = input.now ?? new Date();
  const month = now.getUTCMonth(); // 0–11
  const hour = now.getUTCHours() + input.longitude / 15; // rough local hour
  const localHour = ((hour % 24) + 24) % 24;
  const coastal = Math.abs(input.latitude) < 25 && input.longitude > 75;

  // Monsoon-ish Jun–Sep warmer/humid with light rain chance
  const monsoon = month >= 5 && month <= 8;
  const baseTemp = coastal
    ? monsoon
      ? 30
      : 28
    : monsoon
      ? 32
      : 26;
  const diurnal = Math.sin(((localHour - 4) / 24) * Math.PI * 2) * 3.5;
  const temperatureC = Number((baseTemp + diurnal).toFixed(1));
  const humidity = clamp(Math.round(coastal ? (monsoon ? 78 : 68) : monsoon ? 65 : 48), 20, 100);
  const rainfallMm = monsoon ? Number((1.2 + (month % 3) * 0.4).toFixed(1)) : 0;
  const condition = monsoon
    ? rainfallMm > 1
      ? "light rain"
      : "humid overcast"
    : coastal
      ? "partly cloudy"
      : "clear sky";

  return {
    farmId: input.farmId,
    farmName: input.farmName,
    location: input.location,
    latitude: input.latitude,
    longitude: input.longitude,
    recordedAt: now.toISOString(),
    temperatureC,
    feelsLikeC: Number((temperatureC + (humidity > 70 ? 2.5 : 0.5)).toFixed(1)),
    humidity,
    windSpeedMs: coastal ? 4.2 : 2.8,
    rainfallMm,
    rainProbability: monsoon ? 55 : 15,
    condition,
    icon: monsoon ? "10d" : "02d",
    pressureHpa: 1008,
    source: "AI climate estimate",
  };
}

export function buildFallbackForecast(input: {
  latitude: number;
  longitude: number;
  days?: number;
  now?: Date;
}): ForecastDay[] {
  const days = input.days ?? 7;
  const now = input.now ?? new Date();
  const base = buildFallbackCurrent({
    farmId: "fallback",
    farmName: "fallback",
    location: "fallback",
    latitude: input.latitude,
    longitude: input.longitude,
    now,
  });

  return Array.from({ length: days }, (_, i) => {
    const date = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
    const wobble = Math.sin(i / 1.7) * 1.4;
    const temperatureC = Number((base.temperatureC + wobble).toFixed(1));
    const rainfallMm = Number(
      Math.max(0, base.rainfallMm * (0.6 + (i % 3) * 0.25)).toFixed(1)
    );
    return {
      date: date.toISOString().slice(0, 10),
      temperatureC,
      temperatureMinC: Number((temperatureC - 3.2).toFixed(1)),
      temperatureMaxC: Number((temperatureC + 2.8).toFixed(1)),
      humidity: clamp(base.humidity + (i % 2 === 0 ? 2 : -2), 20, 100),
      windSpeedMs: base.windSpeedMs,
      rainfallMm,
      rainProbability: clamp(
        (base.rainProbability ?? 20) + (rainfallMm > 0 ? 10 : -5),
        0,
        100
      ),
      condition:
        rainfallMm > 1 ? "light rain" : i % 3 === 0 ? "partly cloudy" : base.condition,
      icon: rainfallMm > 1 ? "10d" : "02d",
    };
  });
}
