import { Hono } from "hono";
import type { Context } from "hono";
import {
  createSubTaskSchema,
  toggleSubTaskSchema,
  reorderSubTasksSchema,
} from "@cadence/types";
import {
  listSubTasks,
  addSubTask,
  setSubTaskDone,
  reorderSubTasks,
  deleteSubTask,
} from "../db/sub-tasks";
import { getTaskInProject } from "../db/tasks";
import { validate } from "../lib/validate";
import { HttpError } from "../lib/http-error";
import {
  requireProjectAccess,
  requireProjectWrite,
  getProjectFromContext,
} from "../middleware/authorize";
import type { AppVariables } from "../middleware/session";

// Mounted at /projects/:projectId/tasks/:taskId/subtasks.
export const subTaskRoutes = new Hono<{ Variables: AppVariables }>();

// Ensure the task exists within the accessed project; returns its id.
async function requireTaskId(c: Context<{ Variables: AppVariables }>) {
  const taskId = c.req.param("taskId");
  if (!taskId) throw new HttpError(400, "Missing task id");
  const task = await getTaskInProject(getProjectFromContext(c).id, taskId);
  if (!task) throw new HttpError(404, "Task not found");
  return task.id;
}

subTaskRoutes.get("/", requireProjectAccess, async (c) => {
  return c.json(await listSubTasks(await requireTaskId(c)));
});

subTaskRoutes.post(
  "/",
  requireProjectWrite,
  validate("json", createSubTaskSchema),
  async (c) => {
    return c.json(await addSubTask(await requireTaskId(c), c.req.valid("json").title), 201);
  },
);

subTaskRoutes.post(
  "/reorder",
  requireProjectWrite,
  validate("json", reorderSubTasksSchema),
  async (c) => {
    const taskId = await requireTaskId(c);
    await reorderSubTasks(taskId, c.req.valid("json").ids);
    return c.json(await listSubTasks(taskId));
  },
);

subTaskRoutes.patch(
  "/:subTaskId",
  requireProjectWrite,
  validate("json", toggleSubTaskSchema),
  async (c) => {
    const taskId = await requireTaskId(c);
    const subTask = await setSubTaskDone(taskId, c.req.param("subTaskId"), c.req.valid("json").isDone);
    if (!subTask) throw new HttpError(404, "Sub-task not found");
    return c.json(subTask);
  },
);

subTaskRoutes.delete("/:subTaskId", requireProjectWrite, async (c) => {
  const taskId = await requireTaskId(c);
  const deleted = await deleteSubTask(taskId, c.req.param("subTaskId"));
  if (!deleted) throw new HttpError(404, "Sub-task not found");
  return c.body(null, 204);
});
