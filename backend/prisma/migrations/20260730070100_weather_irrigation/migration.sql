-- CreateTable
CREATE TABLE "weather_records" (
    "id" TEXT NOT NULL,
    "farmId" TEXT,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL,
    "temperatureC" DOUBLE PRECISION NOT NULL,
    "feelsLikeC" DOUBLE PRECISION,
    "humidity" DOUBLE PRECISION NOT NULL,
    "windSpeedMs" DOUBLE PRECISION NOT NULL,
    "rainfallMm" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "rainProbability" DOUBLE PRECISION,
    "condition" TEXT NOT NULL,
    "conditionCode" TEXT,
    "pressureHpa" DOUBLE PRECISION,
    "icon" TEXT,
    "source" TEXT NOT NULL DEFAULT 'openweather',
    "rawJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "weather_records_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "irrigation_schedules" ADD COLUMN "cropId" TEXT;
ALTER TABLE "irrigation_schedules" ADD COLUMN "recommendation" TEXT;
ALTER TABLE "irrigation_schedules" ADD COLUMN "completedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "weather_records_farmId_recordedAt_idx" ON "weather_records"("farmId", "recordedAt");
CREATE INDEX "weather_records_recordedAt_idx" ON "weather_records"("recordedAt");
CREATE INDEX "irrigation_schedules_cropId_idx" ON "irrigation_schedules"("cropId");
CREATE INDEX "irrigation_schedules_status_scheduledAt_idx" ON "irrigation_schedules"("status", "scheduledAt");

-- AddForeignKey
ALTER TABLE "weather_records" ADD CONSTRAINT "weather_records_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "irrigation_schedules" ADD CONSTRAINT "irrigation_schedules_cropId_fkey" FOREIGN KEY ("cropId") REFERENCES "crops"("id") ON DELETE SET NULL ON UPDATE CASCADE;
