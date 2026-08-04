import { Router } from "express";
import { authenticate } from "../middleware/authenticate";
import { weatherController } from "../controllers/weather.controller";
import { cacheControl } from "../middleware/cache-control";
import { CACHE_TTL } from "../cache/cache.service";

export const weatherRoutes = Router();
weatherRoutes.use(authenticate);
weatherRoutes.get(
  "/current",
  cacheControl(CACHE_TTL.WEATHER_CURRENT),
  weatherController.current
);
weatherRoutes.get(
  "/forecast",
  cacheControl(CACHE_TTL.WEATHER_FORECAST),
  weatherController.forecast
);
