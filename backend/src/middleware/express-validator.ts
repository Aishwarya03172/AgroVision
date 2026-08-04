import { validationResult, type ValidationChain } from "express-validator";
import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/app-error";

/**
 * Runs express-validator chains and returns a 400 AppError on failure.
 */
export function validateRequest(validations: ValidationChain[]) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    await Promise.all(validations.map((validation) => validation.run(req)));

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const message = errors
        .array()
        .map((err) => err.msg)
        .join(", ");
      return next(new AppError(400, message));
    }

    next();
  };
}
