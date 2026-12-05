import type { NextFunction, Request, Response } from "express";
import type { ZodSchema } from "zod";
import { AppError } from "../utils/AppError";

type RequestSchema = {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
};

export function validateRequest(schema: RequestSchema | ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const hasSourceSchemas =
      typeof schema === "object" &&
      schema !== null &&
      ("body" in schema || "query" in schema || "params" in schema);

    if (!hasSourceSchemas) {
      const parsed = (schema as ZodSchema).safeParse({
        body: req.body,
        query: req.query,
        params: req.params,
      });

      if (!parsed.success) {
        const errors = parsed.error.issues.map((issue) => ({
          source: issue.path[0] || "request",
          path: issue.path.join("."),
          message: issue.message,
          code: issue.code,
        }));
        next(new AppError("Validation failed", 400, "VALIDATION_ERROR", errors));
        return;
      }

      next();
      return;
    }

    const sourceSchema = schema as RequestSchema;
    const result = {
      body: sourceSchema.body?.safeParse(req.body),
      query: sourceSchema.query?.safeParse(req.query),
      params: sourceSchema.params?.safeParse(req.params),
    };

    const errors = Object.entries(result).flatMap(([source, parsed]) => {
      if (!parsed || parsed.success) return [];
      return parsed.error.issues.map((issue) => ({
        source,
        path: issue.path.join("."),
        message: issue.message,
        code: issue.code,
      }));
    });

    if (errors.length > 0) {
      next(new AppError("Validation failed", 400, "VALIDATION_ERROR", errors));
      return;
    }

    if (sourceSchema.body && result.body?.success) req.body = result.body.data;
    if (sourceSchema.query && result.query?.success) Object.assign(req.query, result.query.data);
    if (sourceSchema.params && result.params?.success) req.params = result.params.data as Request["params"];
    next();
  };
}
