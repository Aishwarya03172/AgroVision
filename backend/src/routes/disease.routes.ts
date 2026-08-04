import { Router } from "express";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { upload } from "../middleware/upload";
import { diseaseController } from "../disease/disease.controller";
import { heavyRateLimiter } from "../middleware/rate-limit";
import { noStoreCache } from "../middleware/cache-control";

export const diseaseRoutes = Router();

diseaseRoutes.use(authenticate);

diseaseRoutes.post(
  "/detect",
  noStoreCache,
  heavyRateLimiter,
  authorize("FARMER", "ADMIN", "AGRONOMIST"),
  upload.single("image"),
  diseaseController.detect
);

diseaseRoutes.get("/history", diseaseController.history);

diseaseRoutes.delete(
  "/:id",
  authorize("FARMER", "ADMIN", "AGRONOMIST"),
  diseaseController.remove
);
