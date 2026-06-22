import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import type { Logger } from "@cadence/logger";
import type { Project } from "@cadence/db";
import type { ProjectRole } from "@cadence/types";
import { auth } from "../lib/auth";
import { HttpError } from "../lib/http-error";

// Everything the request handlers can read off the Hono context.
export type AppVariables = {
  logger: Logger;
  user: typeof auth.$Infer.Session.user | null;
  session: typeof auth.$Infer.Session.session | null;
  // Set by the project authorization middleware (authorize.ts).
  project?: Project;
  projectRole?: ProjectRole;
};

// Returns the authenticated user or throws 401. Use in handlers behind requireAuth
// to read the user without a null check.
export function getUser(c: Context<{ Variables: AppVariables }>) {
  const user = c.get("user");
  if (!user) throw new HttpError(401, "Unauthorized");
  return user;
}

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
