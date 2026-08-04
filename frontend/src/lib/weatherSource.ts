/** Human-readable weather source label for dashboard/widgets. */
export function formatWeatherSource(source?: string | null): string | null {
  if (!source) return null;
  if (source === "openweather" || source.startsWith("openweather")) {
    return "Data source: OpenWeather";
  }
  if (
    source.toLowerCase().includes("estimate") ||
    source.toLowerCase().includes("climate")
  ) {
    return "Data source: AI climate estimate";
  }
  return `Data source: ${source}`;
}

export function isOpenWeatherSource(source?: string | null): boolean {
  return Boolean(source && (source === "openweather" || source.startsWith("openweather")));
}
