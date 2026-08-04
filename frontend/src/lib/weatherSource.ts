/** True when payload originated from OpenWeather (live or stored). */
export function isOpenWeatherSource(source?: string | null): boolean {
  return Boolean(
    source && (source === "openweather" || source.startsWith("openweather"))
  );
}

export function isClimateEstimateSource(source?: string | null): boolean {
  if (!source) return false;
  const s = source.toLowerCase();
  return s.includes("estimate") || s.includes("climate") || s.includes("fallback");
}

/**
 * Human-readable weather source label.
 * Never surfaces "AI climate estimate" when OpenWeather data is present.
 */
export function formatWeatherSource(source?: string | null): string | null {
  if (!source) return null;
  if (isOpenWeatherSource(source)) {
    return "Data source: OpenWeather";
  }
  // Suppress fallback/estimate labels in the UI — product source is OpenWeather.
  if (isClimateEstimateSource(source)) {
    return null;
  }
  return `Data source: ${source}`;
}
