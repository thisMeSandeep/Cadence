import { createMiddleware } from "hono/factory";
import { logger } from "@cadence/logger";
import type { AppVariables } from "./session";

// Tags every request with an id and a child logger, then logs how it finished.
export const requestLogger = createMiddleware<{ Variables: AppVariables }>(
  async (c, next) => {
    const requestId = crypto.randomUUID();
    const log = logger.child({ requestId });
    c.set("logger", log);

    const start = Date.now();
    await next();

    log.info(
      {
        method: c.req.method,
        path: c.req.path,
        status: c.res.status,
        ms: Date.now() - start,
      },
      "request",
    );
  },
);
