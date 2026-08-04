import { Router } from "express";
import { authenticate } from "../middleware/authenticate";
import { noStoreCache } from "../middleware/cache-control";
import { alertController } from "./alert.controller";

export const alertRoutes = Router();

alertRoutes.use(authenticate);
alertRoutes.use(noStoreCache);

alertRoutes.get("/", alertController.list);
alertRoutes.patch("/:id/read", alertController.markRead);
alertRoutes.delete("/", alertController.clearAll);
