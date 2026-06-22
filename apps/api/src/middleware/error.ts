import type { ErrorHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import { ZodError } from "zod";
import { logger } from "@cadence/logger";
import { HttpError } from "../lib/http-error";
import { formatZodError } from "../lib/validate";
import type { AppVariables } from "./session";

// Standard response shapes for the whole API:
//   success: the resource as JSON, e.g. { "id": "...", ... } or a list
//   error:   { "error": { "message": string, "fields"?: { [field]: string[] } } }
// Every error response below follows this shape.
export const onError: ErrorHandler<{ Variables: AppVariables }> = (err, c) => {
  const log = c.get("logger") ?? logger;

  if (err instanceof HttpError) {
    log.warn({ err: err.message, status: err.status }, "request failed");
    return c.json({ error: { message: err.message } }, err.status);
  }

  // Stray ZodError (a handler that parsed directly instead of using validate()).
  if (err instanceof ZodError) {
    return c.json(
      { error: { message: "Validation failed", fields: formatZodError(err) } },
      422,
    );
  }

  // Errors raised by Hono itself (e.g. malformed requests).
  if (err instanceof HTTPException) {
    return err.getResponse();
  }

  log.error({ err }, "unhandled error");
  return c.json({ error: { message: "Internal Server Error" } }, 500);
};
