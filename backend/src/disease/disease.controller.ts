import type { Request, Response, NextFunction } from "express";
import { diseaseDetectionService } from "./disease.service";
import { uploadService } from "../uploads/upload.service";
import { AppError } from "../utils/app-error";

function paramId(req: Request): string {
  const id = req.params.id;
  return Array.isArray(id) ? id[0] : id;
}

export const diseaseController = {
  async detect(req: Request, res: Response, next: NextFunction) {
    const filePath = req.file?.path;
    try {
      if (!filePath) {
        throw new AppError(400, "Image file is required (field name: image)");
      }

      const farmId = String(req.body.farmId ?? "");
      const cropId = String(req.body.cropId ?? "");

      const data = await diseaseDetectionService.detect({
        farmId,
        cropId,
        filePath,
        mimeType: req.file?.mimetype,
        user: req.user!,
      });

      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    } finally {
      await uploadService.cleanupTemp(filePath);
    }
  },

  async history(req: Request, res: Response, next: NextFunction) {
    try {
      const farmId = req.query.farmId ? String(req.query.farmId) : undefined;
      const data = await diseaseDetectionService.history(req.user!, farmId);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await diseaseDetectionService.remove(paramId(req), req.user!);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },
};
