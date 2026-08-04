process.env.NODE_ENV = "test";
process.env.DATABASE_URL =
  process.env.DATABASE_URL ??
  "postgresql://agrovision:agrovision@localhost:5432/agrovision_ai?schema=public";
process.env.JWT_SECRET =
  process.env.JWT_SECRET ?? "test-jwt-secret-min-32-characters-long";
process.env.REDIS_URL = process.env.REDIS_URL ?? "redis://localhost:6379";
