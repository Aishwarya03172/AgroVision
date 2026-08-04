import { z } from "zod";
import { sanitizeString } from "../utils/sanitize";

export const soilTypes = [
  "ALLUVIAL",
  "BLACK",
  "RED",
  "LATERITE",
  "SANDY",
  "LOAMY",
  "CLAYEY",
  "OTHER",
] as const;

export const cropSeasons = [
  "KHARIF",
  "RABI",
  "ZAID",
  "PERENNIAL",
  "OTHER",
] as const;

export const cropStatuses = [
  "PLANTED",
  "GROWING",
  "HARVESTED",
  "FAILED",
] as const;

export const createFarmSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Farm name is required")
    .max(120)
    .transform((v) => sanitizeString(v, { collapse: true, max: 120 })),
  location: z
    .string()
    .trim()
    .min(1, "Location is required")
    .max(200)
    .transform((v) => sanitizeString(v, { collapse: true, max: 200 })),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  soilType: z.enum(soilTypes),
  areaAcres: z.coerce.number().positive("Farm size must be greater than 0"),
});

export const updateFarmSchema = createFarmSchema.partial();

export const createCropSchema = z.object({
  farmId: z.string().min(1, "Farm is required"),
  name: z
    .string()
    .trim()
    .min(1, "Crop name is required")
    .max(120)
    .transform((v) => sanitizeString(v, { collapse: true, max: 120 })),
  season: z.enum(cropSeasons),
  plantingDate: z.string().min(1, "Planting date is required"),
  expectedHarvestDate: z.string().optional().nullable(),
  status: z.enum(cropStatuses).default("PLANTED"),
});

export const updateCropSchema = createCropSchema
  .partial()
  .omit({ farmId: true })
  .extend({
    farmId: z.string().min(1).optional(),
  });

export type CreateFarmDto = z.infer<typeof createFarmSchema>;
export type UpdateFarmDto = z.infer<typeof updateFarmSchema>;
export type CreateCropDto = z.infer<typeof createCropSchema>;
export type UpdateCropDto = z.infer<typeof updateCropSchema>;
