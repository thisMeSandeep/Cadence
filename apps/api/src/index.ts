import { Hono } from "hono";
import { sql } from "drizzle-orm";
import { logger } from "@cadence/logger";
import { env } from "./config/env";
import { db } from "./db/client";

const app = new Hono();

app.get("/health", (c) => c.json({ status: "ok" }));

app.get("/health/db", async (c) => {
  try {
    await db.execute(sql`select 1`);
    return c.json({ status: "ok", db: "up" });
  } catch (error) {
    logger.error({ error }, "Database health check failed");
    return c.json({ status: "error", db: "down" }, 503);
  }
});

logger.info({ port: env.PORT }, "API server starting");

export default {
  port: env.PORT,
  fetch: app.fetch,
};
