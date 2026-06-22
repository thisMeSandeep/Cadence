import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import type { Project } from "@cadence/db";
import type { ProjectRole } from "@cadence/types";
import { getWorkspaceMembership } from "../db/workspaces";
import { getProject, getProjectMembership } from "../db/projects";
import { getTaskInProject } from "../db/tasks";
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

// The D1 rule: access to a project = an explicit project membership OR workspace admin.
// Returns null if the project doesn't exist, { role: null } if it exists but no access,
// and the effective role otherwise (workspace admins act as "lead").
async function loadProjectAccess(projectId: string, userId: string) {
  const project = await getProject(projectId);
  if (!project) return null;
  const [membership, workspaceMembership] = await Promise.all([
    getProjectMembership(projectId, userId),
    getWorkspaceMembership(project.workspaceId, userId),
  ]);
  const isWorkspaceAdmin = workspaceMembership?.role === "admin";
  if (!membership && !isWorkspaceAdmin) return { project, role: null as ProjectRole | null };
  return { project, role: isWorkspaceAdmin ? ("lead" as const) : membership!.role };
}

function projectId(c: Context<{ Variables: AppVariables }>) {
  const id = c.req.param("projectId");
  if (!id) throw new HttpError(400, "Missing project id");
  return id;
}

// Requires the user to have access to the :projectId project (member or workspace admin).
export const requireProjectAccess = createMiddleware<{ Variables: AppVariables }>(
  async (c, next) => {
    const user = getUser(c);
    const access = await loadProjectAccess(projectId(c), user.id);
    if (!access) throw new HttpError(404, "Project not found");
    if (!access.role) throw new HttpError(403, "Forbidden");
    c.set("project", access.project);
    c.set("projectRole", access.role);
    await next();
  },
);

// Requires write access: project lead or developer (or workspace admin). Viewers are read-only.
export const requireProjectWrite = createMiddleware<{ Variables: AppVariables }>(
  async (c, next) => {
    const user = getUser(c);
    const access = await loadProjectAccess(projectId(c), user.id);
    if (!access) throw new HttpError(404, "Project not found");
    if (!access.role || access.role === "viewer") throw new HttpError(403, "Forbidden");
    c.set("project", access.project);
    c.set("projectRole", access.role);
    await next();
  },
);

// Requires the user to manage the project: project lead or workspace admin.
export const requireProjectManage = createMiddleware<{ Variables: AppVariables }>(
  async (c, next) => {
    const user = getUser(c);
    const access = await loadProjectAccess(projectId(c), user.id);
    if (!access) throw new HttpError(404, "Project not found");
    if (access.role !== "lead") throw new HttpError(403, "Requires project lead");
    c.set("project", access.project);
    c.set("projectRole", access.role);
    await next();
  },
);

// Reads the project loaded by the middleware above.
export function getProjectFromContext(c: Context<{ Variables: AppVariables }>): Project {
  const project = c.get("project");
  if (!project) throw new HttpError(500, "Project not loaded");
  return project;
}

// Loads the :taskId task and confirms it belongs to the accessed project. Use after a
// project access/write middleware.
export async function requireTaskInProject(c: Context<{ Variables: AppVariables }>) {
  const taskId = c.req.param("taskId");
  if (!taskId) throw new HttpError(400, "Missing task id");
  const task = await getTaskInProject(getProjectFromContext(c).id, taskId);
  if (!task) throw new HttpError(404, "Task not found");
  return task;
}
