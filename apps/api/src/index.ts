import { Hono } from "hono";
import { env } from "./config/env";

const app = new Hono();

app.get("/health", (c) => c.json({ status: "ok" }));

export default {
  port: env.PORT,
  fetch: app.fetch,
};
