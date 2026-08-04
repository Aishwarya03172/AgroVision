import type { Request, Response, NextFunction } from "express";
import { irrigationService } from "../irrigation/irrigation.service";
import { AppError } from "../utils/app-error";

function paramId(req: Request): string {
  const id = req.params.id;
  return Array.isArray(id) ? id[0] : id;
}

export const irrigationController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const farmId = req.query.farmId ? String(req.query.farmId) : undefined;
      const status = req.query.status ? String(req.query.status) : undefined;
      const grouped = req.query.grouped === "true";

      if (grouped) {
        const data = await irrigationService.getDashboard(req.user!, farmId);
        res.json({ success: true, data });
        return;
      }

      const data = await irrigationService.list(req.user!, { farmId, status });
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await irrigationService.create(req.body, req.user!);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await irrigationService.update(paramId(req), req.body, req.user!);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await irrigationService.remove(paramId(req), req.user!);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },

  async complete(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await irrigationService.markComplete(paramId(req), req.user!);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async recommend(req: Request, res: Response, next: NextFunction) {
    try {
      const farmId = String(req.query.farmId ?? "");
      if (!farmId) throw new AppError(400, "farmId query parameter is required");
      const cropId = req.query.cropId ? String(req.query.cropId) : undefined;
      const data = await irrigationService.recommend(farmId, req.user!, cropId);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
};
