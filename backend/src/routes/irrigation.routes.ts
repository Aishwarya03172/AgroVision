import { Router } from "express";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { validate } from "../middleware/validate";
import { irrigationController } from "../controllers/irrigation.controller";
import {
  createIrrigationSchema,
  updateIrrigationSchema,
} from "../dto/irrigation.dto";

export const irrigationRoutes = Router();

irrigationRoutes.use(authenticate);
irrigationRoutes.get("/", irrigationController.list);
irrigationRoutes.get("/recommendations", irrigationController.recommend);
irrigationRoutes.post(
  "/",
  authorize("FARMER", "ADMIN", "AGRONOMIST"),
  validate(createIrrigationSchema),
  irrigationController.create
);
irrigationRoutes.put(
  "/:id",
  authorize("FARMER", "ADMIN", "AGRONOMIST"),
  validate(updateIrrigationSchema),
  irrigationController.update
);
irrigationRoutes.post(
  "/:id/complete",
  authorize("FARMER", "ADMIN", "AGRONOMIST"),
  irrigationController.complete
);
irrigationRoutes.delete(
  "/:id",
  authorize("FARMER", "ADMIN", "AGRONOMIST"),
  irrigationController.remove
);
