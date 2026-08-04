import type { Request, Response, NextFunction } from "express";
import { predictionService } from "./prediction.service";

export const predictionController = {
  async yield(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await predictionService.predictYield(req.body, req.user!);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async diseaseRisk(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await predictionService.predictDiseaseRisk(
        req.body,
        req.user!
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async marketForecast(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await predictionService.predictMarketForecast(
        req.body,
        req.user!
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async healthScore(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const data = await predictionService.farmHealthScore(id, req.user!);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
};
