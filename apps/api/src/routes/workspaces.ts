import { Hono } from "hono";
import {
  createWorkspaceSchema,
  updateWorkspaceSchema,
  updateMemberRoleSchema,
} from "@cadence/types";
import {
  createWorkspace,
  listWorkspacesForUser,
  getWorkspace,
  updateWorkspace,
  deleteWorkspace,
  listWorkspaceMembers,
  updateMemberRole,
  removeMember,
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

// List the workspace's members (any member).
workspaceRoutes.get("/:workspaceId/members", requireWorkspaceMember, async (c) => {
  return c.json(await listWorkspaceMembers(c.req.param("workspaceId")));
});

// Change a member's role (admin only). The owner's role is fixed — demoting them
// would leave the workspace without a guaranteed admin.
workspaceRoutes.patch(
  "/:workspaceId/members/:userId",
  requireWorkspaceAdmin,
  validate("json", updateMemberRoleSchema),
  async (c) => {
    const workspaceId = c.req.param("workspaceId");
    const userId = c.req.param("userId");
    const workspace = await getWorkspace(workspaceId);
    if (!workspace) throw new HttpError(404, "Workspace not found");
    if (workspace.ownerId === userId) throw new HttpError(400, "Cannot change the workspace owner's role");
    const membership = await updateMemberRole(workspaceId, userId, c.req.valid("json").role);
    if (!membership) throw new HttpError(404, "Member not found");
    return c.json(membership);
  },
);

// Remove a member (admin only). The owner cannot be removed.
workspaceRoutes.delete("/:workspaceId/members/:userId", requireWorkspaceAdmin, async (c) => {
  const workspaceId = c.req.param("workspaceId");
  const userId = c.req.param("userId");
  const workspace = await getWorkspace(workspaceId);
  if (!workspace) throw new HttpError(404, "Workspace not found");
  if (workspace.ownerId === userId) throw new HttpError(400, "Cannot remove the workspace owner");
  const removed = await removeMember(workspaceId, userId);
  if (!removed) throw new HttpError(404, "Member not found");
  return c.body(null, 204);
});
