import { Hono } from "hono";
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
import { validate } from "../lib/validate";
import { HttpError } from "../lib/http-error";
import {
  requireProjectAccess,
  requireProjectWrite,
  requireTaskInProject,
} from "../middleware/authorize";
import type { AppVariables } from "../middleware/session";

// Mounted at /projects/:projectId/tasks/:taskId/subtasks.
export const subTaskRoutes = new Hono<{ Variables: AppVariables }>();

subTaskRoutes.get("/", requireProjectAccess, async (c) => {
  const task = await requireTaskInProject(c);
  return c.json(await listSubTasks(task.id));
});

subTaskRoutes.post(
  "/",
  requireProjectWrite,
  validate("json", createSubTaskSchema),
  async (c) => {
    const task = await requireTaskInProject(c);
    return c.json(await addSubTask(task.id, c.req.valid("json").title), 201);
  },
);

subTaskRoutes.post(
  "/reorder",
  requireProjectWrite,
  validate("json", reorderSubTasksSchema),
  async (c) => {
    const task = await requireTaskInProject(c);
    await reorderSubTasks(task.id, c.req.valid("json").ids);
    return c.json(await listSubTasks(task.id));
  },
);

subTaskRoutes.patch(
  "/:subTaskId",
  requireProjectWrite,
  validate("json", toggleSubTaskSchema),
  async (c) => {
    const task = await requireTaskInProject(c);
    const subTask = await setSubTaskDone(task.id, c.req.param("subTaskId"), c.req.valid("json").isDone);
    if (!subTask) throw new HttpError(404, "Sub-task not found");
    return c.json(subTask);
  },
);

subTaskRoutes.delete("/:subTaskId", requireProjectWrite, async (c) => {
  const task = await requireTaskInProject(c);
  const deleted = await deleteSubTask(task.id, c.req.param("subTaskId"));
  if (!deleted) throw new HttpError(404, "Sub-task not found");
  return c.body(null, 204);
});
