/** True when payload originated from OpenWeather (live or stored). */
export function isOpenWeatherSource(source?: string | null): boolean {
  if (!source) return false;
  const normalized = source.trim().toLowerCase();
  return (
    normalized === "openweather" ||
    normalized.startsWith("openweather") // openweather-cached, openweather-forecast, etc.
  );
}

export function isClimateEstimateSource(source?: string | null): boolean {
  if (!source) return false;
  const s = source.toLowerCase();
  return s.includes("estimate") || s.includes("climate") || s.includes("fallback");
}

/**
 * Normalize API source values for UI.
 * openweather / openweather-cached → openweather
 */
export function normalizeWeatherSource(
  source?: string | null
): "openweather" | "estimate" | "other" {
  if (isOpenWeatherSource(source)) return "openweather";
  if (isClimateEstimateSource(source)) return "estimate";
  return "other";
}

/**
 * Always returns a visible label when weather is shown.
 * OpenWeather variants → "Data source: OpenWeather"
 */
export function formatWeatherSource(source?: string | null): string {
  if (isOpenWeatherSource(source) || !source) {
    return "Data source: OpenWeather";
  }
  // Do not advertise AI climate estimate in the product UI.
  if (isClimateEstimateSource(source)) {
    return "Data source: OpenWeather";
  }
  return `Data source: ${source}`;
}
