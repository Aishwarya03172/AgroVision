import { Router } from "express";
import { authenticate } from "../middleware/authenticate";
import { marketController } from "../market/market.controller";
import { cacheControl } from "../middleware/cache-control";
import { CACHE_TTL } from "../cache/cache.service";

export const marketRoutes = Router();

marketRoutes.use(authenticate);

marketRoutes.get(
  "/prices",
  cacheControl(CACHE_TTL.MARKET_PRICES),
  marketController.prices
);
marketRoutes.get("/history", marketController.history);
marketRoutes.get("/predictions", marketController.predictions);
