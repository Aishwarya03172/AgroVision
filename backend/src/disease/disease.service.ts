import { z } from "zod";
import { prisma } from "../config/database";
import { AppError } from "../utils/app-error";
import type { AuthUser } from "../types/auth";
import { geminiService } from "../ai/gemini.service";
import { uploadService } from "../uploads/upload.service";
import { cacheService } from "../cache/cache.service";

export const diseaseVisionSchema = z.object({
  diseaseName: z.string().min(1),
  confidence: z.coerce.number().min(0).max(100),
  symptoms: z.string().min(1),
  organicTreatment: z.string().min(1),
  chemicalTreatment: z.string().min(1),
  prevention: z.string().min(1),
});

export type DiseaseVisionResult = z.infer<typeof diseaseVisionSchema>;

const detectMetaSchema = z.object({
  farmId: z.string().min(1, "farmId is required"),
  cropId: z.string().min(1, "cropId is required"),
});

function buildVisionPrompt(cropName: string, farmName: string, location: string) {
  return `You are an expert plant pathologist specializing in Indian crops.

Analyze the crop leaf/plant image and return ONLY valid JSON matching this schema:
{
  "diseaseName": "string (or Healthy if no disease)",
  "confidence": 0-100,
  "symptoms": "string describing visible symptoms",
  "organicTreatment": "string with organic / cultural remedies",
  "chemicalTreatment": "string with chemical options and safe use notes",
  "prevention": "string with prevention practices"
}

Context:
- Crop: ${cropName}
- Farm: ${farmName}
- Location: ${location}

Rules:
- Identify the most likely disease or pest damage visible in the image.
- If the plant appears healthy, set diseaseName to "Healthy" and still fill treatments/prevention with maintenance advice.
- confidence must reflect visual certainty.
- Be practical for Indian smallholder farmers.
- Do not include markdown or commentary outside JSON.`;
}

async function assertFarmCropAccess(
  farmId: string,
  cropId: string,
  user: AuthUser
) {
  const farm = await prisma.farm.findUnique({ where: { id: farmId } });
  if (!farm) throw new AppError(404, "Farm not found");
  if (user.role !== "ADMIN" && farm.ownerId !== user.id) {
    throw new AppError(403, "Access denied");
  }

  const crop = await prisma.crop.findUnique({ where: { id: cropId } });
  if (!crop) throw new AppError(404, "Crop not found");
  if (crop.farmId !== farmId) {
    throw new AppError(400, "Crop does not belong to the selected farm");
  }

  return { farm, crop };
}

const includeRelations = {
  farm: { select: { id: true, name: true, location: true } },
  crop: { select: { id: true, name: true, season: true, status: true } },
} as const;

export const diseaseDetectionService = {
  async detect(input: {
    farmId: string;
    cropId: string;
    filePath: string;
    mimeType?: string;
    user: AuthUser;
  }) {
    const meta = detectMetaSchema.safeParse({
      farmId: input.farmId,
      cropId: input.cropId,
    });
    if (!meta.success) {
      throw new AppError(
        400,
        meta.error.errors.map((e) => e.message).join(", ")
      );
    }

    const { farm, crop } = await assertFarmCropAccess(
      meta.data.farmId,
      meta.data.cropId,
      input.user
    );

    const mimeType =
      input.mimeType || uploadService.mimeFromPath(input.filePath);

    const [upload, base64Data] = await Promise.all([
      uploadService.uploadImage(input.filePath),
      uploadService.readAsBase64(input.filePath),
    ]);

    const prompt = buildVisionPrompt(crop.name, farm.name, farm.location);

    let raw: unknown;
    try {
      raw = await geminiService.analyzeImageJson<unknown>({
        prompt,
        mimeType,
        base64Data,
      });
    } catch (error) {
      await uploadService.destroy(upload.publicId);
      throw error;
    }

    const parsed = diseaseVisionSchema.safeParse(raw);
    if (!parsed.success) {
      await uploadService.destroy(upload.publicId);
      throw new AppError(
        502,
        `Gemini disease JSON was invalid: ${parsed.error.errors
          .map((e) => e.message)
          .join(", ")}`
      );
    }

    const saved = await prisma.diseaseDetection.create({
      data: {
        farmId: farm.id,
        cropId: crop.id,
        imageUrl: upload.url,
        diseaseName: parsed.data.diseaseName,
        confidence: parsed.data.confidence,
        symptoms: parsed.data.symptoms,
        organicTreatment: parsed.data.organicTreatment,
        chemicalTreatment: parsed.data.chemicalTreatment,
        prevention: parsed.data.prevention,
        rawResponse: raw as object,
      },
      include: includeRelations,
    });

    await cacheService.invalidateAnalytics();
    return saved;
  },

  async history(user: AuthUser, farmId?: string) {
    return prisma.diseaseDetection.findMany({
      where: {
        ...(farmId ? { farmId } : {}),
        ...(user.role === "ADMIN"
          ? {}
          : { farm: { ownerId: user.id } }),
      },
      select: {
        id: true,
        farmId: true,
        cropId: true,
        imageUrl: true,
        diseaseName: true,
        confidence: true,
        symptoms: true,
        organicTreatment: true,
        chemicalTreatment: true,
        prevention: true,
        rawResponse: true,
        createdAt: true,
        farm: { select: { id: true, name: true, location: true } },
        crop: { select: { id: true, name: true, season: true, status: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  },

  async remove(id: string, user: AuthUser) {
    const existing = await prisma.diseaseDetection.findUnique({
      where: { id },
      include: { farm: { select: { ownerId: true } } },
    });
    if (!existing) throw new AppError(404, "Disease detection not found");
    if (user.role !== "ADMIN" && existing.farm.ownerId !== user.id) {
      throw new AppError(403, "Access denied");
    }
    await prisma.diseaseDetection.delete({ where: { id } });
    await cacheService.invalidateAnalytics();
  },
};
