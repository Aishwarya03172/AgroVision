import type { Request } from "express";
import { diseaseDetectionService } from "../disease/disease.service";
import { AppError } from "../utils/app-error";

/** @deprecated Use diseaseDetectionService via disease controller */
export const diseaseAiService = {
  async detect(req: Request) {
    const filePath = req.file?.path;
    if (!filePath) {
      throw new AppError(400, "Image file is required");
    }
    return diseaseDetectionService.detect({
      farmId: String(req.body.farmId ?? ""),
      cropId: String(req.body.cropId ?? ""),
      filePath,
      mimeType: req.file?.mimetype,
      user: req.user!,
    });
  },
};
