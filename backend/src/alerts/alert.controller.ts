import type { Request, Response, NextFunction } from "express";
import { alertService } from "./alert.service";

function paramId(req: Request): string {
  const id = req.params.id;
  return Array.isArray(id) ? id[0]! : id;
}

export const alertController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const farmId = req.query.farmId ? String(req.query.farmId) : undefined;
      const data = await alertService.list(req.user!, farmId);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async markRead(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await alertService.markRead(req.user!, paramId(req));
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async clearAll(req: Request, res: Response, next: NextFunction) {
    try {
      const farmId = req.query.farmId ? String(req.query.farmId) : undefined;
      const data = await alertService.clearAll(req.user!, farmId);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
};
