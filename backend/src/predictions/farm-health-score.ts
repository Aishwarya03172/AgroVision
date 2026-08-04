export type CropStatusLike = "PLANTED" | "GROWING" | "HARVESTED" | "FAILED" | string;

export type HealthScoreInputs = {
  soilType: string;
  areaAcres: number;
  activeCropCount: number;
  totalCropCount: number;
  irrigationCount: number;
  recentDiseaseCount: number;
  cropStatuses: CropStatusLike[];
  weather: {
    temperatureC: number;
    humidity: number;
    rainfallMm: number;
    condition: string;
  } | null;
  yieldConfidence: number | null;
  diseaseSeverity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" | null;
  marketTrend: "UP" | "DOWN" | "FLAT" | null;
  marketChangePct: number;
  primaryCropName?: string;
};

export type HealthScoreResult = {
  farmScore: number;
  yieldScore: number;
  diseaseScore: number;
  weatherScore: number;
  marketScore: number;
  statusScore: number;
  recommendation: string;
  recommendations: string[];
};

function clamp(n: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function computeStatusScore(input: {
  activeCropCount: number;
  totalCropCount: number;
  irrigationCount: number;
  cropStatuses: CropStatusLike[];
  areaAcres: number;
}): number {
  let score = 45;
  if (input.activeCropCount > 0) score += 25;
  else if (input.totalCropCount > 0) score += 10;
  if (input.irrigationCount > 0) score += 10;
  if (input.areaAcres > 0 && input.areaAcres <= 50) score += 5;
  if (input.cropStatuses.some((s) => s === "FAILED")) score -= 25;
  if (input.cropStatuses.every((s) => s === "HARVESTED") && input.totalCropCount > 0) {
    score -= 5;
  }
  if (input.cropStatuses.some((s) => s === "GROWING")) score += 10;
  return clamp(score);
}

export function computeWeatherScore(
  weather: HealthScoreInputs["weather"]
): number {
  let weatherScore = 55;
  if (weather) {
    weatherScore = 70;
    if (weather.temperatureC >= 15 && weather.temperatureC <= 35) weatherScore += 10;
    if (weather.humidity >= 40 && weather.humidity <= 75) weatherScore += 10;
    if (weather.rainfallMm > 40) weatherScore -= 15;
    if (/storm|extreme/i.test(weather.condition)) weatherScore -= 10;
  }
  return clamp(weatherScore);
}

export function computeYieldScore(input: {
  soilType: string;
  areaAcres: number;
  activeCropCount: number;
  yieldConfidence: number | null;
}): number {
  let yieldScore = input.activeCropCount === 0 ? 40 : 65;
  if (input.soilType === "ALLUVIAL" || input.soilType === "LOAMY") yieldScore += 15;
  if (input.areaAcres > 0) yieldScore += 5;
  if (input.yieldConfidence != null) {
    yieldScore = clamp(yieldScore * 0.55 + input.yieldConfidence * 0.45);
  }
  return clamp(yieldScore);
}

export function computeDiseaseScore(input: {
  recentDiseaseCount: number;
  diseaseSeverity: HealthScoreInputs["diseaseSeverity"];
}): number {
  let diseaseScore = clamp(95 - input.recentDiseaseCount * 18);
  if (input.diseaseSeverity === "CRITICAL") diseaseScore = clamp(diseaseScore - 35);
  else if (input.diseaseSeverity === "HIGH") diseaseScore = clamp(diseaseScore - 22);
  else if (input.diseaseSeverity === "MEDIUM") diseaseScore = clamp(diseaseScore - 10);
  else if (input.diseaseSeverity === "LOW") diseaseScore = clamp(diseaseScore + 5);
  return diseaseScore;
}

export function computeMarketScore(input: {
  hasCrop: boolean;
  marketTrend: HealthScoreInputs["marketTrend"];
  marketChangePct: number;
}): number {
  if (!input.hasCrop) return 55;
  let marketScore = 60;
  if (input.marketTrend === "UP") marketScore = 80;
  else if (input.marketTrend === "DOWN") marketScore = 45;
  else if (input.marketTrend === "FLAT") marketScore = 65;
  return clamp(marketScore + Math.min(10, Math.abs(input.marketChangePct)));
}

export function buildHealthRecommendations(input: {
  activeCropCount: number;
  diseaseScore: number;
  weatherScore: number;
  marketScore: number;
  statusScore: number;
  primaryCropName?: string;
}): string[] {
  const recommendations: string[] = [];
  if (input.activeCropCount === 0) {
    recommendations.push("Register an active crop to improve yield and market scoring.");
  }
  if (input.diseaseScore < 70) {
    recommendations.push("Recent disease pressure — increase scouting and preventive sprays.");
  }
  if (input.weatherScore < 60) {
    recommendations.push("Weather stress detected — adjust irrigation and protect young plants.");
  }
  if (input.marketScore < 55 && input.primaryCropName) {
    recommendations.push(
      `Market trend for ${input.primaryCropName} is weak — consider holding or staggered sales.`
    );
  }
  if (input.statusScore < 60) {
    recommendations.push("Improve crop/farm status — keep active plantings and irrigation records up to date.");
  }
  if (recommendations.length === 0) {
    recommendations.push(
      "Farm conditions look stable — keep routine monitoring and soil health practices."
    );
  }
  return recommendations;
}

/**
 * Weighted composite:
 * yield 25%, disease 20%, weather 20%, market 15%, crop/farm status 20%.
 */
export function computeFarmHealthScore(input: HealthScoreInputs): HealthScoreResult {
  const statusScore = computeStatusScore(input);
  const weatherScore = computeWeatherScore(input.weather);
  const yieldScore = computeYieldScore(input);
  const diseaseScore = computeDiseaseScore(input);
  const marketScore = computeMarketScore({
    hasCrop: input.totalCropCount > 0,
    marketTrend: input.marketTrend,
    marketChangePct: input.marketChangePct,
  });

  const farmScore = clamp(
    yieldScore * 0.25 +
      diseaseScore * 0.2 +
      weatherScore * 0.2 +
      marketScore * 0.15 +
      statusScore * 0.2
  );

  const recommendations = buildHealthRecommendations({
    activeCropCount: input.activeCropCount,
    diseaseScore,
    weatherScore,
    marketScore,
    statusScore,
    primaryCropName: input.primaryCropName,
  });

  return {
    farmScore,
    yieldScore,
    diseaseScore,
    weatherScore,
    marketScore,
    statusScore,
    recommendation: recommendations[0]!,
    recommendations,
  };
}
