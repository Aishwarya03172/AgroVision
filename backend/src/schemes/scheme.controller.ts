import type { Request, Response, NextFunction } from "express";
import { schemeService } from "./scheme.service";

function paramId(req: Request): string {
  const id = req.params.id;
  return Array.isArray(id) ? id[0] : id;
}

export const schemeController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await schemeService.list({
        search: req.query.search ? String(req.query.search) : undefined,
        state: req.query.state ? String(req.query.state) : undefined,
        category: req.query.category ? String(req.query.category) : undefined,
        page: req.query.page ? Number(req.query.page) : undefined,
        pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
      });
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await schemeService.getById(paramId(req));
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await schemeService.create(req.body);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await schemeService.update(paramId(req), req.body);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await schemeService.remove(paramId(req));
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },
};
