import { Router } from "express";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { cropController } from "../controllers/crop.controller";
import { validate } from "../middleware/validate";
import { createCropSchema, updateCropSchema } from "../dto/farm.dto";

export const cropRoutes = Router();

cropRoutes.use(authenticate);
cropRoutes.get("/", cropController.list);
cropRoutes.get("/:id", cropController.getById);
cropRoutes.post(
  "/",
  authorize("FARMER", "ADMIN", "AGRONOMIST"),
  validate(createCropSchema),
  cropController.create
);
cropRoutes.put(
  "/:id",
  authorize("FARMER", "ADMIN", "AGRONOMIST"),
  validate(updateCropSchema),
  cropController.update
);
cropRoutes.patch(
  "/:id",
  authorize("FARMER", "ADMIN", "AGRONOMIST"),
  validate(updateCropSchema),
  cropController.update
);
cropRoutes.delete(
  "/:id",
  authorize("FARMER", "ADMIN", "AGRONOMIST"),
  cropController.remove
);
