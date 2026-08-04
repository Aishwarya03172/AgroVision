import { Router } from "express";
import { authController } from "../controllers/auth.controller";
import { validate } from "../middleware/validate";
import {
  loginSchema,
  registerSchema,
  refreshSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../validators/auth.validator";
import { validateRequest } from "../middleware/express-validator";
import { loginValidation, registerValidation } from "../validators/auth.express";
import { authenticate } from "../middleware/authenticate";
import { authRateLimiter } from "../middleware/rate-limit";
import { noStoreCache } from "../middleware/cache-control";

export const authRoutes = Router();

authRoutes.use(noStoreCache);
authRoutes.use(authRateLimiter);

authRoutes.post(
  "/register",
  validateRequest(registerValidation),
  validate(registerSchema),
  authController.register
);
authRoutes.post(
  "/login",
  validateRequest(loginValidation),
  validate(loginSchema),
  authController.login
);
authRoutes.post("/refresh", validate(refreshSchema), authController.refresh);
authRoutes.post("/logout", authenticate, authController.logout);
authRoutes.get("/me", authenticate, authController.me);
authRoutes.post(
  "/forgot-password",
  validate(forgotPasswordSchema),
  authController.forgotPassword
);
authRoutes.post(
  "/reset-password",
  validate(resetPasswordSchema),
  authController.resetPassword
);
