import { z } from "zod";

const optionalUrl = z
  .union([z.string().url("Official URL must be valid"), z.literal(""), z.null()])
  .optional()
  .transform((value) => (value ? value : null));

export const createSchemeSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().trim().min(1, "Description is required").max(5000),
  category: z.string().trim().min(1, "Category is required").max(100),
  state: z
    .string()
    .trim()
    .min(1, "State is required")
    .max(100)
    .optional()
    .transform((value) => value || "All India"),
  eligibility: z.string().trim().min(1, "Eligibility is required").max(5000),
  benefits: z.string().trim().min(1, "Benefits are required").max(5000),
  requiredDocuments: z
    .array(z.string().trim().min(1))
    .optional()
    .transform((docs) => (docs ?? []).filter(Boolean)),
  officialUrl: optionalUrl,
  lastUpdated: z.coerce.date().optional(),
});

export const updateSchemeSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().min(1).max(5000).optional(),
  category: z.string().trim().min(1).max(100).optional(),
  state: z.string().trim().min(1).max(100).optional(),
  eligibility: z.string().trim().min(1).max(5000).optional(),
  benefits: z.string().trim().min(1).max(5000).optional(),
  requiredDocuments: z.array(z.string().trim().min(1)).optional(),
  officialUrl: optionalUrl,
  lastUpdated: z.coerce.date().optional(),
});

export type CreateSchemeDto = z.infer<typeof createSchemeSchema>;
export type UpdateSchemeDto = z.infer<typeof updateSchemeSchema>;
