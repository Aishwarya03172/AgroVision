import { Router } from "express";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { validate } from "../middleware/validate";
import { createSchemeSchema, updateSchemeSchema } from "../dto/scheme.dto";
import { schemeController } from "../schemes/scheme.controller";
import { cacheControl } from "../middleware/cache-control";
import { adminRateLimiter } from "../middleware/rate-limit";
import { CACHE_TTL } from "../cache/cache.service";

export const schemeRoutes = Router();

schemeRoutes.use(authenticate);

schemeRoutes.get(
  "/",
  cacheControl(CACHE_TTL.GOVERNMENT_SCHEMES),
  schemeController.list
);
schemeRoutes.get("/:id", schemeController.getById);

schemeRoutes.post(
  "/",
  adminRateLimiter,
  authorize("ADMIN"),
  validate(createSchemeSchema),
  schemeController.create
);

schemeRoutes.put(
  "/:id",
  adminRateLimiter,
  authorize("ADMIN"),
  validate(updateSchemeSchema),
  schemeController.update
);

schemeRoutes.delete(
  "/:id",
  adminRateLimiter,
  authorize("ADMIN"),
  schemeController.remove
);
