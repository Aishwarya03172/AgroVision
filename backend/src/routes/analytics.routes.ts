import { Router } from "express";
import { authenticate } from "../middleware/authenticate";
import { analyticsService } from "../services/analytics.service";
import { cacheControl } from "../middleware/cache-control";
import { CACHE_TTL } from "../cache/cache.service";

export const analyticsRoutes = Router();
analyticsRoutes.use(authenticate);

analyticsRoutes.get("/overview", async (req, res, next) => {
  try {
    const data = await analyticsService.overview(req.user!);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

analyticsRoutes.get(
  "/dashboard",
  cacheControl(CACHE_TTL.ANALYTICS_DASHBOARD),
  async (req, res, next) => {
    try {
      const data = await analyticsService.dashboard(req.user!);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);
