import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    setupFiles: ["tests/setup.ts"],
    env: {
      NODE_ENV: "test",
      DATABASE_URL:
        process.env.DATABASE_URL ??
        "postgresql://agrovision:agrovision@localhost:5432/agrovision_ai?schema=public",
      JWT_SECRET: "test-jwt-secret-min-32-characters-long",
      REDIS_URL: process.env.REDIS_URL ?? "redis://localhost:6379",
      CORS_ORIGIN: "http://localhost:3000",
    },
  },
});
