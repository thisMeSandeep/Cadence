import { Hono } from "hono";
import { createSprintSchema, updateSprintSchema } from "@cadence/types";
import {
  createSprint,
  listSprints,
  getSprintInProject,
  getOtherActiveSprint,
  updateSprintInProject,
  deleteSprintInProject,
} from "../db/sprints";
import { listSprintTasks } from "../db/tasks";
import { listProjectMemberIds } from "../db/projects";
import { notify } from "../notifications/create";
import {
  getSprintProgress,
  getSprintCapacity,
  getSprintWorkload,
} from "../db/insights";
import { validate } from "../lib/validate";
import { HttpError } from "../lib/http-error";
import { getUser } from "../middleware/session";
import {
  requireProjectAccess,
  requireProjectManage,
  getProjectFromContext,
} from "../middleware/authorize";
import type { AppVariables } from "../middleware/session";

// Mounted at /projects/:projectId/sprints. Reads need project access; writes need lead/admin.
export const sprintRoutes = new Hono<{ Variables: AppVariables }>();

sprintRoutes.post(
  "/",
  requireProjectManage,
  validate("json", createSprintSchema),
  async (c) => {
    const project = getProjectFromContext(c);
    return c.json(await createSprint(project.id, c.req.valid("json")), 201);
  },
);

sprintRoutes.get("/", requireProjectAccess, async (c) => {
  return c.json(await listSprints(getProjectFromContext(c).id));
});

sprintRoutes.get("/:sprintId", requireProjectAccess, async (c) => {
  const sprint = await getSprintInProject(getProjectFromContext(c).id, c.req.param("sprintId"));
  if (!sprint) throw new HttpError(404, "Sprint not found");
  return c.json(sprint);
});

// Tasks committed to this sprint.
sprintRoutes.get("/:sprintId/tasks", requireProjectAccess, async (c) => {
  const project = getProjectFromContext(c);
  const sprintId = c.req.param("sprintId");
  if (!(await getSprintInProject(project.id, sprintId))) throw new HttpError(404, "Sprint not found");
  return c.json(await listSprintTasks(project.id, sprintId));
});

// Progress: task counts by status.
sprintRoutes.get("/:sprintId/progress", requireProjectAccess, async (c) => {
  const project = getProjectFromContext(c);
  const sprintId = c.req.param("sprintId");
  if (!(await getSprintInProject(project.id, sprintId))) throw new HttpError(404, "Sprint not found");
  return c.json(await getSprintProgress(project.id, sprintId));
});

// Capacity: committed effort vs the sprint's capacity.
sprintRoutes.get("/:sprintId/capacity", requireProjectAccess, async (c) => {
  const capacity = await getSprintCapacity(getProjectFromContext(c).id, c.req.param("sprintId"));
  if (!capacity) throw new HttpError(404, "Sprint not found");
  return c.json(capacity);
});

// Workload: task count and points per assignee.
sprintRoutes.get("/:sprintId/workload", requireProjectAccess, async (c) => {
  const project = getProjectFromContext(c);
  const sprintId = c.req.param("sprintId");
  if (!(await getSprintInProject(project.id, sprintId))) throw new HttpError(404, "Sprint not found");
  return c.json(await getSprintWorkload(project.id, sprintId));
});

sprintRoutes.patch(
  "/:sprintId",
  requireProjectManage,
  validate("json", updateSprintSchema),
  async (c) => {
    const project = getProjectFromContext(c);
    const sprintId = c.req.param("sprintId");
    const before = await getSprintInProject(project.id, sprintId);
    if (!before) throw new HttpError(404, "Sprint not found");

    // One active sprint per project: reject starting a second one (D-convention).
    const patch = c.req.valid("json");
    if (patch.status === "active" && before.status !== "active") {
      if (await getOtherActiveSprint(project.id, sprintId)) {
        throw new HttpError(409, "Another sprint is already active");
      }
    }

    const sprint = await updateSprintInProject(project.id, sprintId, patch);
    if (!sprint) throw new HttpError(404, "Sprint not found");

    // Notify the whole project when a sprint is started (transitions into "active").
    if (before.status !== "active" && sprint.status === "active") {
      const memberIds = await listProjectMemberIds(project.id);
      await notify({
        type: "sprint_started",
        actorId: getUser(c).id,
        projectId: project.id,
        sprintId: sprint.id,
        memberIds,
      });
    }
    return c.json(sprint);
  },
);

sprintRoutes.delete("/:sprintId", requireProjectManage, async (c) => {
  const deleted = await deleteSprintInProject(getProjectFromContext(c).id, c.req.param("sprintId"));
  if (!deleted) throw new HttpError(404, "Sprint not found");
  return c.body(null, 204);
});
