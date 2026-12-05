import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { ZodError } from "zod";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";
import { logger } from "../utils/logger";

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  let statusCode = 500;
  let errorCode = "INTERNAL_ERROR";
  let message = "An unexpected error occurred";
  let details: unknown = undefined;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    errorCode = err.errorCode;
    message = err.message;
    details = err.details;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    errorCode = "VALIDATION_ERROR";
    message = "Validation failed";
    details = err.issues;
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    errorCode = "INVALID_ID";
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    errorCode = "VALIDATION_ERROR";
    message = "Validation failed";
    details = Object.values(err.errors).map((item) => ({
      path: item.path,
      message: item.message,
    }));
  } else if (err instanceof mongoose.mongo.MongoServerError && err.code === 11000) {
    statusCode = 409;
    errorCode = "DUPLICATE_KEY";
    message = "A record with that value already exists";
    details = (err as mongoose.mongo.MongoServerError & { keyValue?: unknown }).keyValue;
  } else if (env.NODE_ENV !== "production" && err instanceof Error) {
    message = err.message;
  }

  if (statusCode >= 500) logger.error({ err }, "Unhandled server error");

  res.status(statusCode).json({
    success: false,
    errorCode,
    message,
    ...(details !== undefined ? { details } : {}),
  });
}

export const globalErrorHandler = errorHandler;
