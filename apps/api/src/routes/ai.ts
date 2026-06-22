import { Hono } from "hono";
import { taskIdeaSchema, expandDescriptionSchema, sprintPlanSchema } from "@cadence/types";
import { isAIConfigured } from "../ai/client";
import { writeTask, expandDescription } from "../ai/task-writer";
import { planSprint } from "../ai/sprint-planner";
import { listBacklog } from "../db/tasks";
import { getSprintCapacity } from "../db/insights";
import { validate } from "../lib/validate";
import { HttpError } from "../lib/http-error";
import { requireAuth } from "../middleware/session";
import { requireProjectAccess, getProjectFromContext } from "../middleware/authorize";
import type { AppVariables } from "../middleware/session";

// Mounted at /ai — every AI endpoint is authenticated. Responses are suggestions: nothing is
// persisted here; the client decides whether to save.
export const aiRoutes = new Hono<{ Variables: AppVariables }>();

aiRoutes.use("*", requireAuth);

// Whether AI features are usable on this deployment (an API key is configured). Lets the web app
// hide AI affordances when unconfigured instead of having calls fail with a 503.
aiRoutes.get("/status", (c) => c.json({ configured: isAIConfigured() }));

// Turn a one-line idea into a structured task suggestion (title, description, acceptance criteria).
aiRoutes.post("/task-writer", validate("json", taskIdeaSchema), async (c) => {
  return c.json(await writeTask(c.req.valid("json").idea));
});

// Expand a terse task description into actionable detail.
aiRoutes.post("/expand-description", validate("json", expandDescriptionSchema), async (c) => {
  const description = await expandDescription(c.req.valid("json"));
  return c.json({ description });
});

// Suggest backlog tasks to pull into a sprint, given a goal — mindful of the sprint's remaining
// capacity. Project-scoped (reads the real backlog); the user confirms, nothing is assigned.
aiRoutes.post(
  "/projects/:projectId/sprints/:sprintId/plan",
  requireProjectAccess,
  validate("json", sprintPlanSchema),
  async (c) => {
    const project = getProjectFromContext(c);
    const capacity = await getSprintCapacity(project.id, c.req.param("sprintId"));
    if (!capacity) throw new HttpError(404, "Sprint not found");
    const backlog = await listBacklog(project.id);
    return c.json(await planSprint({ goal: c.req.valid("json").goal, backlog, capacity }));
  },
);
