import { Hono } from "hono";
import {
  createTaskSchema,
  updateTaskSchema,
  taskFilterSchema,
  moveTaskSchema,
} from "@cadence/types";
import {
  createTask,
  listTasks,
  listBacklog,
  getTaskInProject,
  updateTaskInProject,
  setTaskSprint,
  deleteTaskInProject,
} from "../db/tasks";
import { getSprintInProject } from "../db/sprints";
import { getProjectMembership } from "../db/projects";
import { validate } from "../lib/validate";
import { HttpError } from "../lib/http-error";
import { getUser } from "../middleware/session";
import {
  requireProjectAccess,
  requireProjectWrite,
  getProjectFromContext,
} from "../middleware/authorize";
import type { AppVariables } from "../middleware/session";

// Mounted at /projects/:projectId/tasks. Reads need project access; writes exclude viewers.
export const taskRoutes = new Hono<{ Variables: AppVariables }>();

// A sprint must belong to this project, and an assignee must be a project member.
async function assertRefs(
  projectId: string,
  refs: { sprintId?: string | null; assigneeId?: string | null },
) {
  if (refs.sprintId && !(await getSprintInProject(projectId, refs.sprintId))) {
    throw new HttpError(400, "Sprint does not belong to this project");
  }
  if (refs.assigneeId && !(await getProjectMembership(projectId, refs.assigneeId))) {
    throw new HttpError(400, "Assignee is not a project member");
  }
}

taskRoutes.post("/", requireProjectWrite, validate("json", createTaskSchema), async (c) => {
  const project = getProjectFromContext(c);
  const input = c.req.valid("json");
  await assertRefs(project.id, input);
  const task = await createTask(project.id, getUser(c).id, input);
  return c.json(task, 201);
});

taskRoutes.get("/", requireProjectAccess, validate("query", taskFilterSchema), async (c) => {
  return c.json(await listTasks(getProjectFromContext(c).id, c.req.valid("query")));
});

// Registered before /:taskId so the static path wins.
taskRoutes.get("/backlog", requireProjectAccess, async (c) => {
  return c.json(await listBacklog(getProjectFromContext(c).id));
});

// Move a task into a sprint or back to the backlog (sprintId: null).
taskRoutes.put(
  "/:taskId/sprint",
  requireProjectWrite,
  validate("json", moveTaskSchema),
  async (c) => {
    const project = getProjectFromContext(c);
    const taskId = c.req.param("taskId");
    if (!(await getTaskInProject(project.id, taskId))) throw new HttpError(404, "Task not found");
    const { sprintId } = c.req.valid("json");
    await assertRefs(project.id, { sprintId });
    return c.json(await setTaskSprint(project.id, taskId, sprintId));
  },
);

taskRoutes.get("/:taskId", requireProjectAccess, async (c) => {
  const task = await getTaskInProject(getProjectFromContext(c).id, c.req.param("taskId"));
  if (!task) throw new HttpError(404, "Task not found");
  return c.json(task);
});

taskRoutes.patch(
  "/:taskId",
  requireProjectWrite,
  validate("json", updateTaskSchema),
  async (c) => {
    const project = getProjectFromContext(c);
    const patch = c.req.valid("json");
    await assertRefs(project.id, patch);
    const task = await updateTaskInProject(project.id, c.req.param("taskId"), patch);
    if (!task) throw new HttpError(404, "Task not found");
    return c.json(task);
  },
);

taskRoutes.delete("/:taskId", requireProjectWrite, async (c) => {
  const deleted = await deleteTaskInProject(getProjectFromContext(c).id, c.req.param("taskId"));
  if (!deleted) throw new HttpError(404, "Task not found");
  return c.body(null, 204);
});
