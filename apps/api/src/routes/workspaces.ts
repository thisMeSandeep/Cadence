import { Hono } from "hono";
import { createWorkspaceSchema, updateWorkspaceSchema } from "@cadence/types";
import {
  createWorkspace,
  listWorkspacesForUser,
  getWorkspace,
  updateWorkspace,
  deleteWorkspace,
} from "../db/workspaces";
import { validate } from "../lib/validate";
import { HttpError } from "../lib/http-error";
import { requireAuth, getUser } from "../middleware/session";
import { requireWorkspaceMember, requireWorkspaceAdmin } from "../middleware/authorize";
import type { AppVariables } from "../middleware/session";

export const workspaceRoutes = new Hono<{ Variables: AppVariables }>();

// Create a workspace; the creator becomes its admin.
workspaceRoutes.post("/", requireAuth, validate("json", createWorkspaceSchema), async (c) => {
  const user = getUser(c);
  const workspace = await createWorkspace({ ...c.req.valid("json"), ownerId: user.id });
  return c.json(workspace, 201);
});

// List the workspaces the current user belongs to.
workspaceRoutes.get("/", requireAuth, async (c) => {
  const user = getUser(c);
  return c.json(await listWorkspacesForUser(user.id));
});

// Read a workspace (any member).
workspaceRoutes.get("/:workspaceId", requireWorkspaceMember, async (c) => {
  const workspace = await getWorkspace(c.req.param("workspaceId"));
  if (!workspace) throw new HttpError(404, "Workspace not found");
  return c.json(workspace);
});

// Update a workspace (admin only).
workspaceRoutes.patch(
  "/:workspaceId",
  requireWorkspaceAdmin,
  validate("json", updateWorkspaceSchema),
  async (c) => {
    const workspace = await updateWorkspace(c.req.param("workspaceId"), c.req.valid("json"));
    if (!workspace) throw new HttpError(404, "Workspace not found");
    return c.json(workspace);
  },
);

// Delete a workspace (admin only).
workspaceRoutes.delete("/:workspaceId", requireWorkspaceAdmin, async (c) => {
  await deleteWorkspace(c.req.param("workspaceId"));
  return c.body(null, 204);
});
