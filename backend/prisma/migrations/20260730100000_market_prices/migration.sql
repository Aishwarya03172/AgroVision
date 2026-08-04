-- CreateTable
CREATE TABLE "market_prices" (
    "id" TEXT NOT NULL,
    "cropName" TEXT NOT NULL,
    "market" TEXT NOT NULL,
    "state" TEXT,
    "district" TEXT,
    "variety" TEXT,
    "minPrice" DOUBLE PRECISION,
    "maxPrice" DOUBLE PRECISION,
    "modalPrice" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'INR/quintal',
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "recordedAt" TIMESTAMP(3) NOT NULL,
    "source" TEXT NOT NULL,
    "rawJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "market_prices_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "market_prices_cropName_recordedAt_idx" ON "market_prices"("cropName", "recordedAt");
CREATE INDEX "market_prices_market_recordedAt_idx" ON "market_prices"("market", "recordedAt");
CREATE INDEX "market_prices_source_recordedAt_idx" ON "market_prices"("source", "recordedAt");
