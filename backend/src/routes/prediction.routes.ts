import { Router } from "express";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { heavyRateLimiter } from "../middleware/rate-limit";
import { noStoreCache } from "../middleware/cache-control";
import { predictionController } from "../predictions/prediction.controller";

export const predictionRoutes = Router();

predictionRoutes.use(authenticate);
predictionRoutes.use(noStoreCache);

predictionRoutes.post(
  "/yield",
  heavyRateLimiter,
  authorize("FARMER", "ADMIN", "AGRONOMIST", "VIEWER"),
  predictionController.yield
);

predictionRoutes.post(
  "/disease-risk",
  heavyRateLimiter,
  authorize("FARMER", "ADMIN", "AGRONOMIST", "VIEWER"),
  predictionController.diseaseRisk
);

predictionRoutes.post(
  "/market-forecast",
  heavyRateLimiter,
  authorize("FARMER", "ADMIN", "AGRONOMIST", "VIEWER"),
  predictionController.marketForecast
);
