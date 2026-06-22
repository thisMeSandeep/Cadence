import { createMiddleware } from "hono/factory";
import { getWorkspaceMembership } from "../db/workspaces";
import { HttpError } from "../lib/http-error";
import { getUser } from "./session";
import type { AppVariables } from "./session";

// Requires the user to be a member of the workspace named by the :workspaceId route param.
export const requireWorkspaceMember = createMiddleware<{ Variables: AppVariables }>(
  async (c, next) => {
    const user = getUser(c);
    const workspaceId = c.req.param("workspaceId");
    if (!workspaceId) throw new HttpError(400, "Missing workspace id");
    const membership = await getWorkspaceMembership(workspaceId, user.id);
    if (!membership) throw new HttpError(403, "Forbidden");
    await next();
  },
);

// Requires the user to be an admin of the workspace named by the :workspaceId route param.
export const requireWorkspaceAdmin = createMiddleware<{ Variables: AppVariables }>(
  async (c, next) => {
    const user = getUser(c);
    const workspaceId = c.req.param("workspaceId");
    if (!workspaceId) throw new HttpError(400, "Missing workspace id");
    const membership = await getWorkspaceMembership(workspaceId, user.id);
    if (!membership || membership.role !== "admin") throw new HttpError(403, "Forbidden");
    await next();
  },
);
