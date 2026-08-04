import type { Request, Response, NextFunction } from "express";
import { weatherService } from "../weather/weather.service";
import { AppError } from "../utils/app-error";

function parseRefresh(value: unknown) {
  if (Array.isArray(value)) value = value[0];
  return value === "true" || value === "1" || value === true;
}

export const weatherController = {
  async current(req: Request, res: Response, next: NextFunction) {
    try {
      const farmId = String(req.query.farmId ?? "");
      if (!farmId) throw new AppError(400, "farmId query parameter is required");
      const data = await weatherService.getCurrent(farmId, req.user!, {
        refresh: parseRefresh(req.query.refresh),
      });
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async forecast(req: Request, res: Response, next: NextFunction) {
    try {
      const farmId = String(req.query.farmId ?? "");
      if (!farmId) throw new AppError(400, "farmId query parameter is required");
      const data = await weatherService.getForecast(farmId, req.user!, {
        refresh: parseRefresh(req.query.refresh),
      });
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
};
