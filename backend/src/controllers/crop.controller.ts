import type { Request, Response, NextFunction } from "express";
import { cropService } from "../services/crop.service";

function paramId(req: Request): string {
  const id = req.params.id;
  return Array.isArray(id) ? id[0] : id;
}

export const cropController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const farmId = req.query.farmId ? String(req.query.farmId) : undefined;
      const data = await cropService.list(farmId, req.user!);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await cropService.getById(paramId(req), req.user!);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await cropService.create(req.body, req.user!);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await cropService.update(paramId(req), req.body, req.user!);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await cropService.remove(paramId(req), req.user!);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },
};
