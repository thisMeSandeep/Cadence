import { Hono } from "hono";
import { logger } from "@cadence/logger";
import { env } from "./config/env";

const app = new Hono();

app.get("/health", (c) => c.json({ status: "ok" }));

logger.info({ port: env.PORT }, "API server starting");

export default {
  port: env.PORT,
  fetch: app.fetch,
};
