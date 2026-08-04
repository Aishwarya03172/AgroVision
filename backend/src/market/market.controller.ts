import type { Request, Response, NextFunction } from "express";
import { marketService } from "./market.service";

export const marketController = {
  async prices(req: Request, res: Response, next: NextFunction) {
    try {
      const cropName = req.query.cropName
        ? String(req.query.cropName)
        : undefined;
      const state = req.query.state ? String(req.query.state) : undefined;
      const limit = req.query.limit ? Number(req.query.limit) : undefined;
      const data = await marketService.getPrices({ cropName, state, limit });
      res.json({
        success: true,
        data,
        meta: { crops: marketService.supportedCrops() },
      });
    } catch (err) {
      next(err);
    }
  },

  async history(req: Request, res: Response, next: NextFunction) {
    try {
      const cropName = req.query.cropName
        ? String(req.query.cropName)
        : undefined;
      const market = req.query.market ? String(req.query.market) : undefined;
      const days = req.query.days ? Number(req.query.days) : undefined;
      const refresh = String(req.query.refresh ?? "") === "true";
      const data = await marketService.getHistory({
        cropName,
        market,
        days,
        refresh,
      });
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async predictions(req: Request, res: Response, next: NextFunction) {
    try {
      const cropName = req.query.cropName
        ? String(req.query.cropName)
        : undefined;
      const farmId = req.query.farmId ? String(req.query.farmId) : undefined;
      const data = await marketService.getPredictions({
        cropName,
        farmId,
        user: req.user!,
      });
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
};
