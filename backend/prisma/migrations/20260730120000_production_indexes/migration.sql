-- Production performance indexes

CREATE INDEX IF NOT EXISTS "users_role_isActive_idx" ON "users"("role", "isActive");
CREATE INDEX IF NOT EXISTS "users_isActive_idx" ON "users"("isActive");

CREATE INDEX IF NOT EXISTS "refresh_tokens_expiresAt_idx" ON "refresh_tokens"("expiresAt");

CREATE INDEX IF NOT EXISTS "crops_status_idx" ON "crops"("status");
CREATE INDEX IF NOT EXISTS "crops_farmId_status_idx" ON "crops"("farmId", "status");
CREATE INDEX IF NOT EXISTS "crops_name_idx" ON "crops"("name");

CREATE INDEX IF NOT EXISTS "disease_detections_createdAt_idx" ON "disease_detections"("createdAt");
CREATE INDEX IF NOT EXISTS "disease_detections_confidence_idx" ON "disease_detections"("confidence");

CREATE INDEX IF NOT EXISTS "irrigation_schedules_farmId_status_idx" ON "irrigation_schedules"("farmId", "status");
CREATE INDEX IF NOT EXISTS "irrigation_schedules_scheduledAt_idx" ON "irrigation_schedules"("scheduledAt");

CREATE INDEX IF NOT EXISTS "schemes_lastUpdated_idx" ON "schemes"("lastUpdated");
CREATE INDEX IF NOT EXISTS "schemes_category_state_idx" ON "schemes"("category", "state");

CREATE INDEX IF NOT EXISTS "market_prices_cropName_state_recordedAt_idx" ON "market_prices"("cropName", "state", "recordedAt");

-- Deduplicate before unique constraint (keep earliest row per key)
DELETE FROM "market_prices" a
USING "market_prices" b
WHERE a."id" > b."id"
  AND a."cropName" = b."cropName"
  AND a."market" = b."market"
  AND a."recordedAt" = b."recordedAt"
  AND a."source" = b."source";

CREATE UNIQUE INDEX IF NOT EXISTS "market_prices_cropName_market_recordedAt_source_key"
  ON "market_prices"("cropName", "market", "recordedAt", "source");
