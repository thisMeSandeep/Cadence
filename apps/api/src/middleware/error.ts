import type { ErrorHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import { ZodError } from "zod";
import { logger } from "@cadence/logger";
import { env } from "../config/env";
import { HttpError } from "../lib/http-error";
import { formatZodError } from "../lib/validate";
import type { AppVariables } from "./session";


export const onError: ErrorHandler<{ Variables: AppVariables }> = (err, c) => {
  const log = c.get("logger") ?? logger;

  let res: Response;
  if (err instanceof HttpError) {
    log.warn({ err: err.message, status: err.status }, "request failed");
    res = c.json({ error: { message: err.message } }, err.status);
  } else if (err instanceof ZodError) {
    // Stray ZodError (a handler that parsed directly instead of using validate()).
    res = c.json(
      { error: { message: "Validation failed", fields: formatZodError(err) } },
      422,
    );
  } else if (err instanceof HTTPException) {
    // Errors raised by Hono itself (e.g. malformed requests).
    res = err.getResponse();
  } else {
    log.error({ err }, "unhandled error");
    res = c.json({ error: { message: "Internal Server Error" } }, 500);
  }
  res.headers.set("Access-Control-Allow-Origin", env.WEB_URL);
  res.headers.set("Access-Control-Allow-Credentials", "true");
  return res;
};
