-- AlterTable: rebuild disease_detections for Gemini Vision pipeline
DROP TABLE IF EXISTS "disease_detections";

DROP TYPE IF EXISTS "DiseaseSeverity";

CREATE TABLE "disease_detections" (
    "id" TEXT NOT NULL,
    "farmId" TEXT NOT NULL,
    "cropId" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "diseaseName" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "symptoms" TEXT NOT NULL,
    "organicTreatment" TEXT NOT NULL,
    "chemicalTreatment" TEXT NOT NULL,
    "prevention" TEXT NOT NULL,
    "rawResponse" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "disease_detections_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "disease_detections_farmId_createdAt_idx" ON "disease_detections"("farmId", "createdAt");
CREATE INDEX "disease_detections_cropId_idx" ON "disease_detections"("cropId");

ALTER TABLE "disease_detections" ADD CONSTRAINT "disease_detections_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "disease_detections" ADD CONSTRAINT "disease_detections_cropId_fkey" FOREIGN KEY ("cropId") REFERENCES "crops"("id") ON DELETE CASCADE ON UPDATE CASCADE;
