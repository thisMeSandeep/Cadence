import { Hono } from "hono";
import { createRelationSchema } from "@cadence/types";
import { createRelation, listRelations, deleteRelation } from "../db/relations";
import { getTaskInProject } from "../db/tasks";
import { validate } from "../lib/validate";
import { HttpError } from "../lib/http-error";
import {
  requireProjectAccess,
  requireProjectWrite,
  requireTaskInProject,
  getProjectFromContext,
} from "../middleware/authorize";
import type { AppVariables } from "../middleware/session";

// Mounted at /projects/:projectId/tasks/:taskId/relations.
export const relationRoutes = new Hono<{ Variables: AppVariables }>();

relationRoutes.get("/", requireProjectAccess, async (c) => {
  const task = await requireTaskInProject(c);
  return c.json(await listRelations(task.id));
});

relationRoutes.post(
  "/",
  requireProjectWrite,
  validate("json", createRelationSchema),
  async (c) => {
    const project = getProjectFromContext(c);
    const task = await requireTaskInProject(c);
    const { targetTaskId, type } = c.req.valid("json");

    if (targetTaskId === task.id) throw new HttpError(400, "A task can't relate to itself");
    if (!(await getTaskInProject(project.id, targetTaskId))) {
      throw new HttpError(400, "Target task is not in this project");
    }

    const relation = await createRelation(task.id, targetTaskId, type);
    if (!relation) throw new HttpError(409, "Relation already exists");
    return c.json(relation, 201);
  },
);

relationRoutes.delete("/:relationId", requireProjectWrite, async (c) => {
  const task = await requireTaskInProject(c);
  const deleted = await deleteRelation(task.id, c.req.param("relationId"));
  if (!deleted) throw new HttpError(404, "Relation not found");
  return c.body(null, 204);
});
