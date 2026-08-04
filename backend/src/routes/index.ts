import { Router } from "express";
import { authRoutes } from "./auth.routes";
import { farmRoutes } from "./farm.routes";
import { cropRoutes } from "./crop.routes";
import { weatherRoutes } from "./weather.routes";
import { diseaseRoutes } from "./disease.routes";
import { marketRoutes } from "./market.routes";
import { schemeRoutes } from "./scheme.routes";
import { analyticsRoutes } from "./analytics.routes";
import { irrigationRoutes } from "./irrigation.routes";
import { aiRoutes } from "./ai.routes";
import { predictionRoutes } from "./prediction.routes";
import { alertRoutes } from "../alerts/alert.routes";

export const routes = Router();

routes.use("/auth", authRoutes);
routes.use("/farms", farmRoutes);
routes.use("/crops", cropRoutes);
routes.use("/weather", weatherRoutes);
routes.use("/disease", diseaseRoutes);
routes.use("/market", marketRoutes);
routes.use("/schemes", schemeRoutes);
routes.use("/government-schemes", schemeRoutes);
routes.use("/analytics", analyticsRoutes);
routes.use("/irrigation", irrigationRoutes);
routes.use("/ai", aiRoutes);
routes.use("/predictions", predictionRoutes);
routes.use("/alerts", alertRoutes);
