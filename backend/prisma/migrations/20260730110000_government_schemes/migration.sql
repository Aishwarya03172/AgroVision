-- Rebuild schemes table for Government Scheme Portal
DROP TABLE IF EXISTS "schemes";

CREATE TABLE "schemes" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'All India',
    "eligibility" TEXT NOT NULL,
    "benefits" TEXT NOT NULL,
    "requiredDocuments" TEXT[],
    "officialUrl" TEXT,
    "lastUpdated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "schemes_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "schemes_state_idx" ON "schemes"("state");
CREATE INDEX "schemes_category_idx" ON "schemes"("category");
CREATE INDEX "schemes_title_idx" ON "schemes"("title");
