import { Router } from "express";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { geminiController } from "../ai/gemini.controller";
import { heavyRateLimiter } from "../middleware/rate-limit";
import { noStoreCache } from "../middleware/cache-control";
import { upload } from "../middleware/upload";
import { diseaseController } from "../disease/disease.controller";

export const aiRoutes = Router();

aiRoutes.use(authenticate);
aiRoutes.use(noStoreCache);

aiRoutes.post("/test", heavyRateLimiter, geminiController.test);
aiRoutes.post(
  "/recommend",
  heavyRateLimiter,
  authorize("FARMER", "ADMIN", "AGRONOMIST"),
  geminiController.recommend
);
aiRoutes.post(
  "/crop-recommendation",
  heavyRateLimiter,
  authorize("FARMER", "ADMIN", "AGRONOMIST", "VIEWER"),
  geminiController.cropRecommendation
);
aiRoutes.get("/recommendations", geminiController.listRecommendations);
aiRoutes.delete(
  "/recommendations/:id",
  authorize("FARMER", "ADMIN", "AGRONOMIST"),
  geminiController.deleteRecommendation
);

/** Image disease detection scoped by crop: POST /ai/disease/:cropId */
aiRoutes.post(
  "/disease/:cropId",
  heavyRateLimiter,
  authorize("FARMER", "ADMIN", "AGRONOMIST"),
  upload.single("image"),
  (req, _res, next) => {
    const cropId = Array.isArray(req.params.cropId)
      ? req.params.cropId[0]
      : req.params.cropId;
    req.body.cropId = cropId;
    next();
  },
  diseaseController.detect
);
