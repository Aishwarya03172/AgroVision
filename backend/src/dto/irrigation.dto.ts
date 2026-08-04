import { z } from "zod";
import { IrrigationStatus } from "@prisma/client";

export const irrigationStatuses = [
  "SCHEDULED",
  "ACTIVE",
  "COMPLETED",
  "CANCELLED",
] as const;

export const createIrrigationSchema = z.object({
  farmId: z.string().min(1, "Farm is required"),
  cropId: z.string().optional().nullable(),
  scheduledAt: z.string().min(1, "Scheduled time is required"),
  durationMin: z.coerce.number().int().positive("Duration must be greater than 0"),
  waterLiters: z.coerce.number().positive().optional().nullable(),
  status: z.enum(irrigationStatuses).default("SCHEDULED"),
  notes: z.string().max(500).optional().nullable(),
  recommendation: z.string().max(1000).optional().nullable(),
});

export const updateIrrigationSchema = createIrrigationSchema.partial().extend({
  completedAt: z.string().optional().nullable(),
});

export type CreateIrrigationDto = z.infer<typeof createIrrigationSchema>;
export type UpdateIrrigationDto = z.infer<typeof updateIrrigationSchema>;

export { IrrigationStatus };
