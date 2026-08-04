import type { Request, Response, NextFunction } from "express";
import multer from "multer";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { AppError } from "../utils/app-error";
import { env } from "../config/env";
import { logger } from "../utils/logger";

function prismaMessage(err: Prisma.PrismaClientKnownRequestError) {
  switch (err.code) {
    case "P2002":
      return {
        status: 409,
        message: "A record with this value already exists",
        code: "CONFLICT",
      };
    case "P2025":
      return {
        status: 404,
        message: "Record not found",
        code: "NOT_FOUND",
      };
    case "P2003":
      return {
        status: 400,
        message: "Invalid related record reference",
        code: "FOREIGN_KEY",
      };
    case "P2014":
      return {
        status: 400,
        message: "Invalid relation constraint",
        code: "RELATION",
      };
    default:
      return {
        status: 400,
        message: "Database request failed",
        code: err.code,
      };
  }
}

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
) {
  const requestId = req.requestId;

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: { message: err.message, code: err.code },
      meta: { requestId },
    });
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      error: {
        message: err.errors.map((e) => e.message).join(", "),
        code: "VALIDATION_ERROR",
        details: err.errors.map((e) => ({
          path: e.path.join("."),
          message: e.message,
        })),
      },
      meta: { requestId },
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    const mapped = prismaMessage(err);
    logger.warn(
      { err, requestId, code: err.code, path: req.originalUrl },
      "Prisma known error"
    );
    return res.status(mapped.status).json({
      success: false,
      error: { message: mapped.message, code: mapped.code },
      meta: { requestId },
    });
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    return res.status(400).json({
      success: false,
      error: { message: "Invalid database query parameters", code: "VALIDATION_ERROR" },
      meta: { requestId },
    });
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Image must be 10MB or smaller"
        : err.message;
    return res.status(400).json({
      success: false,
      error: { message, code: "UPLOAD_ERROR" },
      meta: { requestId },
    });
  }

  if (err.message === "Only image uploads are allowed") {
    return res.status(400).json({
      success: false,
      error: { message: err.message, code: "UPLOAD_ERROR" },
      meta: { requestId },
    });
  }

  logger.error(
    {
      err,
      stack: err.stack,
      requestId,
      userId: req.user?.id,
      path: req.originalUrl,
      method: req.method,
    },
    "Unhandled error"
  );

  return res.status(500).json({
    success: false,
    error: {
      message:
        env.NODE_ENV === "production" ? "Internal server error" : err.message,
      code: "INTERNAL_ERROR",
    },
    meta: { requestId },
  });
}
