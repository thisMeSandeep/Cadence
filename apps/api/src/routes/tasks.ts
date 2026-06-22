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
import { recordActivity, recordTaskChanges, listActivity } from "../db/activity";
import { notify } from "../notifications/create";
import { publishTaskEvent } from "../realtime/publish";
import { validate } from "../lib/validate";
import { HttpError } from "../lib/http-error";
import { getUser } from "../middleware/session";
import {
  requireProjectAccess,
  requireProjectWrite,
  requireTaskInProject,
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
  await recordActivity(task.id, getUser(c).id, "created");
  await publishTaskEvent("created", task);
  if (task.assigneeId) {
    await notify({
      type: "task_assigned",
      actorId: getUser(c).id,
      projectId: project.id,
      taskId: task.id,
      assigneeId: task.assigneeId,
    });
  }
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
    const before = await getTaskInProject(project.id, taskId);
    if (!before) throw new HttpError(404, "Task not found");
    const { sprintId } = c.req.valid("json");
    await assertRefs(project.id, { sprintId });
    const after = await setTaskSprint(project.id, taskId, sprintId);
    if (!after) throw new HttpError(404, "Task not found");
    await recordTaskChanges(getUser(c).id, before, after);
    await publishTaskEvent("moved", after);
    return c.json(after);
  },
);

taskRoutes.get("/:taskId", requireProjectAccess, async (c) => {
  const task = await getTaskInProject(getProjectFromContext(c).id, c.req.param("taskId"));
  if (!task) throw new HttpError(404, "Task not found");
  return c.json(task);
});

// The task's activity feed (newest first).
taskRoutes.get("/:taskId/activity", requireProjectAccess, async (c) => {
  const task = await requireTaskInProject(c);
  return c.json(await listActivity(task.id));
});

taskRoutes.patch(
  "/:taskId",
  requireProjectWrite,
  validate("json", updateTaskSchema),
  async (c) => {
    const project = getProjectFromContext(c);
    const taskId = c.req.param("taskId");
    const before = await getTaskInProject(project.id, taskId);
    if (!before) throw new HttpError(404, "Task not found");
    const patch = c.req.valid("json");
    await assertRefs(project.id, patch);
    const after = await updateTaskInProject(project.id, taskId, patch);
    if (!after) throw new HttpError(404, "Task not found");
    await recordTaskChanges(getUser(c).id, before, after);
    await publishTaskEvent("updated", after);

    const actorId = getUser(c).id;
    if (after.assigneeId && after.assigneeId !== before.assigneeId) {
      await notify({ type: "task_assigned", actorId, projectId: project.id, taskId: after.id, assigneeId: after.assigneeId });
    }
    if (after.status !== before.status) {
      await notify({
        type: "task_status_changed",
        actorId,
        projectId: project.id,
        taskId: after.id,
        status: after.status,
        assigneeId: after.assigneeId,
        reporterId: after.reporterId,
      });
    }
    if (after.isBlocked && !before.isBlocked) {
      await notify({
        type: "task_blocked",
        actorId,
        projectId: project.id,
        taskId: after.id,
        assigneeId: after.assigneeId,
        reporterId: after.reporterId,
      });
    }
    return c.json(after);
  },
);

taskRoutes.delete("/:taskId", requireProjectWrite, async (c) => {
  const deleted = await deleteTaskInProject(getProjectFromContext(c).id, c.req.param("taskId"));
  if (!deleted) throw new HttpError(404, "Task not found");
  await publishTaskEvent("deleted", deleted);
  return c.body(null, 204);
});
