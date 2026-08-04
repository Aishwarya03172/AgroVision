import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().default(4000),
    API_PREFIX: z.string().default("/api/v1"),
    DATABASE_URL: z.string().min(1),
    REDIS_URL: z.string().default("redis://localhost:6379"),
    JWT_SECRET: z.string().min(32).optional(),
    JWT_ACCESS_SECRET: z.string().min(32).optional(),
    JWT_REFRESH_SECRET: z.string().min(32).optional(),
    JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
    JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),
    CORS_ORIGIN: z.string().default("http://localhost:3000"),
    FRONTEND_URL: z.string().default("http://localhost:3000"),
    MAIL_HOST: z.string().optional(),
    MAIL_PORT: z.coerce.number().optional(),
    MAIL_USERNAME: z.string().optional(),
    MAIL_PASSWORD: z.string().optional(),
    MAIL_FROM: z.string().optional(),
    GEMINI_API_KEY: z.string().optional(),
    WEATHER_API_KEY: z.string().optional(),
    WEATHER_API_BASE_URL: z.string().optional(),
    CLOUDINARY_CLOUD_NAME: z.string().optional(),
    CLOUDINARY_API_KEY: z.string().optional(),
    CLOUDINARY_API_SECRET: z.string().optional(),
    MARKET_API_KEY: z.string().optional(),
    MARKET_API_BASE_URL: z.string().optional(),
    RATE_LIMIT_WINDOW_MS: z.coerce.number().default(900_000),
    RATE_LIMIT_MAX: z.coerce.number().default(100),
    RATE_LIMIT_AUTH_WINDOW_MS: z.coerce.number().default(900_000),
    RATE_LIMIT_AUTH_MAX: z.coerce.number().default(20),
    RATE_LIMIT_HEAVY_WINDOW_MS: z.coerce.number().default(900_000),
    RATE_LIMIT_HEAVY_MAX: z.coerce.number().default(30),
    RATE_LIMIT_ADMIN_WINDOW_MS: z.coerce.number().default(900_000),
    RATE_LIMIT_ADMIN_MAX: z.coerce.number().default(300),
    TRUST_PROXY: z
      .string()
      .optional()
      .transform((v) => v === "true" || v === "1"),
  })
  .superRefine((data, ctx) => {
    if (!data.JWT_SECRET && !data.JWT_ACCESS_SECRET) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "JWT_SECRET or JWT_ACCESS_SECRET is required",
        path: ["JWT_SECRET"],
      });
    }
  })
  .transform((data) => {
    const accessSecret = data.JWT_ACCESS_SECRET ?? data.JWT_SECRET!;
    const refreshSecret = data.JWT_REFRESH_SECRET ?? data.JWT_SECRET ?? accessSecret;
    const corsOrigins = data.CORS_ORIGIN.split(",")
      .map((o) => o.trim())
      .filter(Boolean);
    return {
      ...data,
      JWT_ACCESS_SECRET: accessSecret,
      JWT_REFRESH_SECRET: refreshSecret,
      JWT_SECRET: data.JWT_SECRET ?? accessSecret,
      CORS_ORIGINS: corsOrigins,
    };
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // eslint-disable-next-line no-console
  console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
