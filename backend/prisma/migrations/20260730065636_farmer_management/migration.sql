-- CreateEnum
CREATE TYPE "SoilType" AS ENUM ('ALLUVIAL', 'BLACK', 'RED', 'LATERITE', 'SANDY', 'LOAMY', 'CLAYEY', 'OTHER');

-- CreateEnum
CREATE TYPE "CropSeason" AS ENUM ('KHARIF', 'RABI', 'ZAID', 'PERENNIAL', 'OTHER');

-- AlterTable farms: convert hectares -> acres and soilType -> enum
ALTER TABLE "farms" ADD COLUMN "areaAcres" DOUBLE PRECISION;

UPDATE "farms"
SET "areaAcres" = COALESCE("areaHectares", 0) * 2.47105
WHERE "areaAcres" IS NULL;

ALTER TABLE "farms" ALTER COLUMN "areaAcres" SET NOT NULL;

ALTER TABLE "farms" ADD COLUMN "soilType_new" "SoilType" NOT NULL DEFAULT 'OTHER';

UPDATE "farms"
SET "soilType_new" = CASE
  WHEN UPPER(COALESCE("soilType", '')) LIKE '%ALLUVIAL%' THEN 'ALLUVIAL'::"SoilType"
  WHEN UPPER(COALESCE("soilType", '')) LIKE '%BLACK%' THEN 'BLACK'::"SoilType"
  WHEN UPPER(COALESCE("soilType", '')) LIKE '%RED%' THEN 'RED'::"SoilType"
  WHEN UPPER(COALESCE("soilType", '')) LIKE '%LATERITE%' THEN 'LATERITE'::"SoilType"
  WHEN UPPER(COALESCE("soilType", '')) LIKE '%SAND%' THEN 'SANDY'::"SoilType"
  WHEN UPPER(COALESCE("soilType", '')) LIKE '%LOAM%' THEN 'LOAMY'::"SoilType"
  WHEN UPPER(COALESCE("soilType", '')) LIKE '%CLAY%' THEN 'CLAYEY'::"SoilType"
  ELSE 'OTHER'::"SoilType"
END;

ALTER TABLE "farms" DROP COLUMN "soilType";
ALTER TABLE "farms" RENAME COLUMN "soilType_new" TO "soilType";
ALTER TABLE "farms" DROP COLUMN "areaHectares";

-- AlterTable crops: add season, drop variety
ALTER TABLE "crops" ADD COLUMN "season" "CropSeason" NOT NULL DEFAULT 'OTHER';
ALTER TABLE "crops" DROP COLUMN IF EXISTS "variety";
