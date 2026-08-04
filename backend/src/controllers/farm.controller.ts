import type { Request, Response, NextFunction } from "express";
import { farmService } from "../services/farm.service";

function paramId(req: Request): string {
  const id = req.params.id;
  return Array.isArray(id) ? id[0] : id;
}

export const farmController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await farmService.list(req.user!);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await farmService.getById(paramId(req), req.user!);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await farmService.create(req.body, req.user!);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await farmService.update(paramId(req), req.body, req.user!);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await farmService.remove(paramId(req), req.user!);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },
};
