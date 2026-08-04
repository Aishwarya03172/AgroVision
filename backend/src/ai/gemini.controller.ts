import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { geminiService } from "./gemini.service";
import { recommendationService } from "./recommendation.service";
import { AppError } from "../utils/app-error";

const testPromptSchema = z.object({
  prompt: z
    .string({
      required_error: "prompt is required",
      invalid_type_error: "prompt must be a string",
    })
    .trim()
    .min(1, "prompt is required")
    .max(4000, "prompt is too long"),
});

const recommendSchema = z.object({
  farmId: z.string().min(1, "farmId is required"),
});

function paramId(req: Request): string {
  const id = req.params.id;
  return Array.isArray(id) ? id[0] : id;
}

export const geminiController = {
  async test(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = testPromptSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(
          400,
          parsed.error.errors.map((issue) => issue.message).join(", ")
        );
      }

      const response = await geminiService.generateText(parsed.data.prompt);
      res.json({
        success: true,
        response,
      });
    } catch (err) {
      next(err);
    }
  },

  async recommend(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = recommendSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(
          400,
          parsed.error.errors.map((issue) => issue.message).join(", ")
        );
      }

      const data = await recommendationService.recommend(
        parsed.data.farmId,
        req.user!
      );
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async cropRecommendation(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = recommendSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(
          400,
          parsed.error.errors.map((issue) => issue.message).join(", ")
        );
      }

      const data = await recommendationService.cropRecommendation(
        parsed.data.farmId,
        req.user!
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async listRecommendations(req: Request, res: Response, next: NextFunction) {
    try {
      const farmId = req.query.farmId ? String(req.query.farmId) : undefined;
      const data = await recommendationService.list(req.user!, farmId);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async deleteRecommendation(req: Request, res: Response, next: NextFunction) {
    try {
      await recommendationService.remove(paramId(req), req.user!);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },
};
