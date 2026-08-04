import { PrismaClient, Role, SoilType, CropSeason, CropStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const SCHEME_SEEDS = [
  {
    id: "scheme-pm-kisan",
    title: "PM-KISAN",
    description:
      "Pradhan Mantri Kisan Samman Nidhi provides income support to landholding farmer families across India to meet agricultural and household needs.",
    category: "Income Support",
    state: "All India",
    eligibility:
      "All landholding farmer families with cultivable land, subject to exclusion criteria for institutional landholders and higher-income categories as notified by the Government of India.",
    benefits:
      "₹6,000 per year transferred directly to the farmer's bank account in three equal installments of ₹2,000.",
    requiredDocuments: [
      "Aadhaar card",
      "Land ownership records",
      "Bank account details (Aadhaar-seeded)",
      "Mobile number",
    ],
    officialUrl: "https://pmkisan.gov.in",
  },
  {
    id: "scheme-pmfby",
    title: "Pradhan Mantri Fasal Bima Yojana",
    description:
      "Crop insurance scheme that protects farmers against yield losses due to natural calamities, pests, and diseases, with affordable premiums.",
    category: "Crop Insurance",
    state: "All India",
    eligibility:
      "All farmers including sharecroppers and tenant farmers growing notified crops in notified areas. Enrolment is available for both loanee and non-loanee farmers.",
    benefits:
      "Insurance cover for sowing to post-harvest losses with low farmer premium (typically 1.5%–5% of sum insured depending on crop season).",
    requiredDocuments: [
      "Aadhaar card",
      "Land records / tenancy proof",
      "Bank passbook",
      "Sowing declaration / crop details",
    ],
    officialUrl: "https://pmfby.gov.in",
  },
  {
    id: "scheme-kcc",
    title: "Kisan Credit Card",
    description:
      "Provides farmers timely and adequate credit for cultivation and related activities through a flexible revolving credit facility.",
    category: "Credit",
    state: "All India",
    eligibility:
      "Farmers (individual/joint), tenant farmers, oral lessees, sharecroppers, and self-help groups / joint liability groups of farmers.",
    benefits:
      "Short-term credit for crops, post-harvest expenses, and farm asset maintenance, with interest subvention benefits where applicable.",
    requiredDocuments: [
      "Identity proof (Aadhaar/Voter ID)",
      "Address proof",
      "Land documents / cultivation proof",
      "Passport-size photographs",
      "Bank KYC documents",
    ],
    officialUrl: "https://www.nabard.org/content1.aspx?id=572&catid=23&mid=530",
  },
  {
    id: "scheme-soil-health-card",
    title: "Soil Health Card",
    description:
      "Provides farmers with soil nutrient status and fertilizer recommendations to improve soil health and optimize input use.",
    category: "Soil & Inputs",
    state: "All India",
    eligibility:
      "All farmers. Soil samples are collected periodically from farm holdings and tested through government soil testing laboratories.",
    benefits:
      "Crop-wise nutrient recommendations, balanced fertilizer use guidance, and improved long-term soil productivity.",
    requiredDocuments: [
      "Farmer identity proof",
      "Land details / survey number",
      "Contact mobile number",
    ],
    officialUrl: "https://www.soilhealth.dac.gov.in",
  },
  {
    id: "scheme-pmksy",
    title: "PM Krishi Sinchai Yojana",
    description:
      "Aims to expand irrigated area, improve on-farm water use efficiency, and promote precision irrigation such as micro-irrigation.",
    category: "Irrigation",
    state: "All India",
    eligibility:
      "Farmers and farmer groups eligible under state implementation guidelines for micro-irrigation and watershed / command area components.",
    benefits:
      "Subsidy support for drip/sprinkler systems and assistance for water conservation and irrigation infrastructure as per state norms.",
    requiredDocuments: [
      "Aadhaar card",
      "Land ownership / lease documents",
      "Bank account details",
      "Quotation / estimate for irrigation system (where required)",
    ],
    officialUrl: "https://pmksy.gov.in",
  },
] as const;

async function main() {
  const passwordHash = await bcrypt.hash("Admin@12345", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@agrovision.ai" },
    update: {},
    create: {
      email: "admin@agrovision.ai",
      passwordHash,
      firstName: "System",
      lastName: "Admin",
      role: Role.ADMIN,
    },
  });

  const farmerHash = await bcrypt.hash("Farmer@12345", 12);
  const farmer = await prisma.user.upsert({
    where: { email: "farmer@agrovision.ai" },
    update: {},
    create: {
      email: "farmer@agrovision.ai",
      passwordHash: farmerHash,
      firstName: "Ravi",
      lastName: "Patel",
      role: Role.FARMER,
    },
  });

  const farm = await prisma.farm.upsert({
    where: { id: "seed-farm-001" },
    update: {
      name: "Green Valley Farm",
      location: "Visakhapatnam",
      latitude: 17.6868,
      longitude: 83.2185,
      areaAcres: 5,
      soilType: SoilType.LOAMY,
    },
    create: {
      id: "seed-farm-001",
      name: "Green Valley Farm",
      location: "Visakhapatnam",
      latitude: 17.6868,
      longitude: 83.2185,
      areaAcres: 5,
      soilType: SoilType.LOAMY,
      ownerId: farmer.id,
    },
  });

  const existingCrop = await prisma.crop.findFirst({
    where: { farmId: farm.id },
    orderBy: { createdAt: "asc" },
  });

  if (existingCrop) {
    await prisma.crop.update({
      where: { id: existingCrop.id },
      data: {
        name: "Rice",
        season: CropSeason.KHARIF,
        plantingDate: new Date("2026-06-15"),
        expectedHarvestDate: new Date("2026-11-15"),
        status: CropStatus.GROWING,
      },
    });
  } else {
    await prisma.crop.create({
      data: {
        farmId: farm.id,
        name: "Rice",
        season: CropSeason.KHARIF,
        plantingDate: new Date("2026-06-15"),
        expectedHarvestDate: new Date("2026-11-15"),
        status: CropStatus.GROWING,
      },
    });
  }

  for (const scheme of SCHEME_SEEDS) {
    await prisma.scheme.upsert({
      where: { id: scheme.id },
      update: {
        title: scheme.title,
        description: scheme.description,
        category: scheme.category,
        state: scheme.state,
        eligibility: scheme.eligibility,
        benefits: scheme.benefits,
        requiredDocuments: [...scheme.requiredDocuments],
        officialUrl: scheme.officialUrl,
        lastUpdated: new Date(),
      },
      create: {
        id: scheme.id,
        title: scheme.title,
        description: scheme.description,
        category: scheme.category,
        state: scheme.state,
        eligibility: scheme.eligibility,
        benefits: scheme.benefits,
        requiredDocuments: [...scheme.requiredDocuments],
        officialUrl: scheme.officialUrl,
        lastUpdated: new Date(),
      },
    });
  }

  console.log("Seed complete:", {
    admin: admin.email,
    farmer: farmer.email,
    farm: farm.name,
    schemes: SCHEME_SEEDS.length,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
