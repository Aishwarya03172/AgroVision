import { z } from "zod";
import { sanitizeString } from "../utils/sanitize";

export const loginSchema = z.object({
  email: z.string().email().transform((v) => v.toLowerCase().trim()),
  password: z.string().min(8).max(128),
});

export const registerSchema = z.object({
  email: z.string().email().transform((v) => v.toLowerCase().trim()),
  password: z
    .string()
    .min(8)
    .max(128)
    .regex(/[A-Z]/, "Must include an uppercase letter")
    .regex(/[0-9]/, "Must include a number"),
  firstName: z
    .string()
    .min(1)
    .max(80)
    .transform((v) => sanitizeString(v, { collapse: true, max: 80 })),
  lastName: z
    .string()
    .min(1)
    .max(80)
    .transform((v) => sanitizeString(v, { collapse: true, max: 80 })),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(20).max(2000),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email().transform((v) => v.toLowerCase().trim()),
});

export const resetPasswordSchema = z.object({
  token: z.string().uuid("Invalid reset token"),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Z]/, "Must include an uppercase letter")
    .regex(/[a-z]/, "Must include a lowercase letter")
    .regex(/[0-9]/, "Must include a number")
    .regex(/[^A-Za-z0-9]/, "Must include a special character"),
});
