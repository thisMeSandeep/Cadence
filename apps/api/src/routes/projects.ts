import { Hono } from "hono";
import {
  createProjectSchema,
  updateProjectSchema,
  addProjectMemberSchema,
  updateProjectMemberRoleSchema,
} from "@cadence/types";
import {
  createProject,
  listAllProjectsInWorkspace,
  listProjectsForMember,
  listProjectMembers,
  updateProject,
  deleteProject,
  addProjectMember,
  updateProjectMemberRole,
  removeProjectMember,
} from "../db/projects";
import { getWorkspaceMembership } from "../db/workspaces";
import { validate } from "../lib/validate";
import { HttpError } from "../lib/http-error";
import { requireAuth, getUser } from "../middleware/session";
import {
  requireWorkspaceMember,
  requireProjectAccess,
  requireProjectManage,
  getProjectFromContext,
} from "../middleware/authorize";
import type { AppVariables } from "../middleware/session";

// Mounted at /workspaces/:workspaceId/projects — create and list.
export const workspaceProjectRoutes = new Hono<{ Variables: AppVariables }>();

function workspaceId(c: { req: { param: (n: string) => string | undefined } }) {
  const id = c.req.param("workspaceId");
  if (!id) throw new HttpError(400, "Missing workspace id");
  return id;
}

// Any workspace member can create a project and becomes its lead.
workspaceProjectRoutes.post(
  "/",
  requireWorkspaceMember,
  validate("json", createProjectSchema),
  async (c) => {
    const user = getUser(c);
    const project = await createProject({
      workspaceId: workspaceId(c),
      ...c.req.valid("json"),
      creatorId: user.id,
    });
    return c.json(project, 201);
  },
);

// List the projects the user can see: workspace admins see all; others see their own.
workspaceProjectRoutes.get("/", requireWorkspaceMember, async (c) => {
  const user = getUser(c);
  const id = workspaceId(c);
  const membership = await getWorkspaceMembership(id, user.id);
  const projects =
    membership?.role === "admin"
      ? await listAllProjectsInWorkspace(id)
      : await listProjectsForMember(id, user.id);
  return c.json(projects);
});

// Mounted at /projects — read/manage a single project and its members.
export const projectRoutes = new Hono<{ Variables: AppVariables }>();

// Read a project (member or workspace admin).
projectRoutes.get("/:projectId", requireProjectAccess, (c) => {
  return c.json(getProjectFromContext(c));
});

// Update a project (lead or workspace admin).
projectRoutes.patch(
  "/:projectId",
  requireProjectManage,
  validate("json", updateProjectSchema),
  async (c) => {
    const project = await updateProject(c.req.param("projectId"), c.req.valid("json"));
    if (!project) throw new HttpError(404, "Project not found");
    return c.json(project);
  },
);

// Delete a project (lead or workspace admin).
projectRoutes.delete("/:projectId", requireProjectManage, async (c) => {
  await deleteProject(c.req.param("projectId"));
  return c.body(null, 204);
});

// List a project's members (anyone with project access).
projectRoutes.get("/:projectId/members", requireProjectAccess, async (c) => {
  return c.json(await listProjectMembers(c.req.param("projectId")));
});

// Add a member (lead or workspace admin). The target must already be in the workspace.
projectRoutes.post(
  "/:projectId/members",
  requireProjectManage,
  validate("json", addProjectMemberSchema),
  async (c) => {
    const project = getProjectFromContext(c);
    const { userId, role } = c.req.valid("json");
    const inWorkspace = await getWorkspaceMembership(project.workspaceId, userId);
    if (!inWorkspace) throw new HttpError(400, "User is not a member of the workspace");

    const member = await addProjectMember(project.id, userId, role);
    if (!member) throw new HttpError(409, "User is already a project member");
    return c.json(member, 201);
  },
);

// Change a member's role (lead or workspace admin).
projectRoutes.patch(
  "/:projectId/members/:userId",
  requireProjectManage,
  validate("json", updateProjectMemberRoleSchema),
  async (c) => {
    const member = await updateProjectMemberRole(
      c.req.param("projectId"),
      c.req.param("userId"),
      c.req.valid("json").role,
    );
    if (!member) throw new HttpError(404, "Project member not found");
    return c.json(member);
  },
);

// Remove a member (lead or workspace admin).
projectRoutes.delete("/:projectId/members/:userId", requireProjectManage, async (c) => {
  const removed = await removeProjectMember(c.req.param("projectId"), c.req.param("userId"));
  if (!removed) throw new HttpError(404, "Project member not found");
  return c.body(null, 204);
});
