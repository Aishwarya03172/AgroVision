/**
 * Domain interfaces (Clean Architecture ports).
 * Controllers depend on services; services depend on repositories via these contracts.
 */

import type { AuthUser } from "../types/auth";
import type { CreateFarmDto, UpdateFarmDto } from "../dto/farm.dto";

export interface IFarmService {
  list(user: AuthUser): Promise<unknown[]>;
  getById(id: string, user: AuthUser): Promise<unknown>;
  create(dto: CreateFarmDto, user: AuthUser): Promise<unknown>;
  update(id: string, dto: UpdateFarmDto, user: AuthUser): Promise<unknown>;
  remove(id: string, user: AuthUser): Promise<void>;
}

export interface IWeatherProvider {
  getForecast(lat: number, lon: number): Promise<unknown[]>;
}

export interface IMarketProvider {
  getPrices(cropName?: string): Promise<unknown[]>;
}

export interface IAiDiseaseDetector {
  detectFromImage(imageBuffer: Buffer, mimeType: string): Promise<{
    diseaseName: string;
    confidence: number;
    severity: string;
    recommendations: string[];
  }>;
}
