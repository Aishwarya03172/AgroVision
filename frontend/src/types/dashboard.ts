export type SoilType =
  | "ALLUVIAL"
  | "BLACK"
  | "RED"
  | "LATERITE"
  | "SANDY"
  | "LOAMY"
  | "CLAYEY"
  | "OTHER";

export type CropSeason = "KHARIF" | "RABI" | "ZAID" | "PERENNIAL" | "OTHER";
export type CropStatus = "PLANTED" | "GROWING" | "HARVESTED" | "FAILED";
export type IrrigationStatus =
  | "SCHEDULED"
  | "ACTIVE"
  | "COMPLETED"
  | "CANCELLED";

export type AnalyticsOverview = {
  totalFarms: number;
  activeCrops: number;
  upcomingIrrigation: number;
  diseaseAlerts: number;
};

export type AnalyticsDashboard = {
  summary: {
    totalFarmers: number;
    totalFarms: number;
    totalCrops: number;
    totalRecommendations: number;
    totalDiseaseDetections: number;
    totalIrrigationTasks: number;
    completedIrrigation: number;
    totalGovernmentSchemes: number;
  };
  charts: {
    cropDistribution: Array<{ name: string; count: number }>;
    soilTypeDistribution: Array<{ soilType: SoilType; count: number }>;
    irrigationTrend: Array<{ date: string; count: number }>;
    diseaseTrend: Array<{ date: string; count: number }>;
    recommendationTrend: Array<{ date: string; count: number }>;
    weatherTrend: Array<{
      date: string;
      avgTempC: number | null;
      avgHumidity: number | null;
      rainfallMm: number;
    }>;
    marketPriceTrend: Array<{
      date: string;
      avgModalPrice: number;
      samples: number;
    }>;
  };
  generatedAt: string;
};

export type Farm = {
  id: string;
  name: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  areaAcres: number;
  soilType: SoilType;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  _count: { crops: number; irrigations: number };
};

export type Crop = {
  id: string;
  farmId: string;
  name: string;
  season: CropSeason;
  plantingDate: string;
  expectedHarvestDate: string | null;
  status: CropStatus;
  createdAt: string;
  updatedAt: string;
  farm: { id: string; name: string; location: string };
};

export type CurrentWeather = {
  farmId: string;
  farmName: string;
  location: string;
  latitude: number;
  longitude: number;
  recordedAt: string;
  temperatureC: number;
  feelsLikeC: number | null;
  humidity: number;
  windSpeedMs: number;
  rainfallMm: number;
  rainProbability: number | null;
  condition: string;
  icon: string | null;
  pressureHpa: number | null;
  source: string;
};

export type ForecastDay = {
  date: string;
  temperatureC: number;
  temperatureMinC: number;
  temperatureMaxC: number;
  humidity: number;
  windSpeedMs: number;
  rainfallMm: number;
  rainProbability: number;
  condition: string;
  icon: string | null;
};

export type IrrigationItem = {
  id: string;
  farmId: string;
  cropId: string | null;
  scheduledAt: string;
  durationMin: number;
  waterLiters: number | null;
  status: IrrigationStatus;
  notes: string | null;
  recommendation: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  farm: {
    id: string;
    name: string;
    location: string;
    soilType: SoilType;
  };
  crop: {
    id: string;
    name: string;
    season: CropSeason;
    status: CropStatus;
  } | null;
};

export type IrrigationDashboard = {
  today: IrrigationItem[];
  upcoming: IrrigationItem[];
  completed: IrrigationItem[];
  all: IrrigationItem[];
};

export type MarketPrice = {
  id: string;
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
  recordedAt: string;
  source: string;
  createdAt: string;
};

export type MarketHistory = {
  cropName: string;
  days: number;
  changePct: number;
  trend: "UP" | "DOWN" | "FLAT";
  series: Array<{
    date: string;
    modalPrice: number;
    minPrice: number;
    maxPrice: number;
    market: string;
    source: string;
    samples: number;
  }>;
  points: MarketPrice[];
};

export type MarketPredictions = {
  cropName: string;
  season: "KHARIF" | "RABI" | "ZAID";
  generatedAt: string;
  currentAveragePrice: number;
  currency: "INR";
  unit: "INR/quintal";
  trend: "UP" | "DOWN" | "FLAT";
  changePct: number;
  prices: MarketPrice[];
  weather: {
    temperatureC: number;
    humidity: number;
    rainfallMm: number;
    condition: string;
    farmName?: string;
    location?: string;
  } | null;
  advice: {
    action: "SELL_NOW" | "HOLD" | "SELL_PARTIAL" | "WAIT";
    confidence: number;
    summary: string;
    rationale: string;
    priceOutlook: string;
    risks: string;
    suggestedWindow: string;
  };
  source: string;
  forecastPeriod?: string;
  location?: string;
};

export type Scheme = {
  id: string;
  title: string;
  description: string;
  category: string;
  state: string;
  eligibility: string;
  benefits: string;
  requiredDocuments: string[];
  officialUrl: string | null;
  lastUpdated: string;
  createdAt: string;
};

export type SchemeListResponse = {
  success: true;
  data: Scheme[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    categories: string[];
    states: string[];
  };
};

export type DiseaseDetection = {
  id: string;
  farmId: string;
  cropId: string;
  imageUrl: string;
  diseaseName: string;
  confidence: number;
  symptoms: string;
  organicTreatment: string;
  chemicalTreatment: string;
  prevention: string;
  createdAt: string;
  farm: { id: string; name: string; location: string };
  crop: {
    id: string;
    name: string;
    season: CropSeason;
    status: CropStatus;
  };
};

export type RecommendationCrop = {
  cropName: string;
  suitabilityScore: number;
  whyRecommended: string;
  expectedYield: string;
  waterRequirement: string;
  fertilizerSuggestion: string;
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  estimatedProfit: string;
};

export type Recommendation = {
  id: string;
  farmId: string;
  farmerId: string;
  prompt: string;
  response: {
    season?: string;
    summary?: string;
    crops?: RecommendationCrop[];
    generatedAt?: string;
  };
  season: string | null;
  createdAt: string;
  farm: {
    id: string;
    name: string;
    location: string;
    soilType: SoilType;
    areaAcres: number;
  };
};

export type DashboardAlert = {
  id: string;
  type: "disease" | "irrigation" | "market";
  severity: "critical" | "warning" | "info";
  title: string;
  message: string;
  createdAt: string;
  unread: boolean;
};
