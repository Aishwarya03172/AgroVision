import { Router } from "express";
import { farmController } from "../controllers/farm.controller";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { validate } from "../middleware/validate";
import { createFarmSchema, updateFarmSchema } from "../dto/farm.dto";
import { predictionController } from "../predictions/prediction.controller";

export const farmRoutes = Router();

farmRoutes.use(authenticate);
farmRoutes.get("/", farmController.list);
farmRoutes.get("/:id/health-score", predictionController.healthScore);
farmRoutes.get("/:id", farmController.getById);
farmRoutes.post(
  "/",
  authorize("FARMER", "ADMIN", "AGRONOMIST"),
  validate(createFarmSchema),
  farmController.create
);
farmRoutes.put(
  "/:id",
  authorize("FARMER", "ADMIN", "AGRONOMIST"),
  validate(updateFarmSchema),
  farmController.update
);
farmRoutes.patch(
  "/:id",
  authorize("FARMER", "ADMIN", "AGRONOMIST"),
  validate(updateFarmSchema),
  farmController.update
);
farmRoutes.delete("/:id", authorize("FARMER", "ADMIN"), farmController.remove);
