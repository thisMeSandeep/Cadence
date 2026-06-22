import { createMiddleware } from "hono/factory";
import type { Logger } from "@cadence/logger";
import { auth } from "../lib/auth";

// Everything the request handlers can read off the Hono context.
export type AppVariables = {
  logger: Logger;
  user: typeof auth.$Infer.Session.user | null;
  session: typeof auth.$Infer.Session.session | null;
};

// Resolves the Better Auth session from the request and puts the user/session on the context.
export const sessionMiddleware = createMiddleware<{ Variables: AppVariables }>(
  async (c, next) => {
    const result = await auth.api.getSession({ headers: c.req.raw.headers });
    c.set("user", result?.user ?? null);
    c.set("session", result?.session ?? null);
    await next();
  },
);

// Rejects the request with 401 when there's no authenticated user. Runs after sessionMiddleware.
export const requireAuth = createMiddleware<{ Variables: AppVariables }>(
  async (c, next) => {
    if (!c.get("user")) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    await next();
  },
);
