import { Hono } from "hono";
import { cors } from "hono/cors";
import { sql } from "drizzle-orm";
import { logger } from "@cadence/logger";
import { env } from "./config/env";
import { db } from "./db/client";
import { listTasksAssignedTo } from "./db/tasks";
import { auth } from "./lib/auth";
import {
  sessionMiddleware,
  requireAuth,
  getUser,
  type AppVariables,
} from "./middleware/session";
import { requestLogger } from "./middleware/request-log";
import { onError } from "./middleware/error";
import { workspaceRoutes } from "./routes/workspaces";
import { invitationRoutes, acceptInvitationRoutes } from "./routes/invitations";
import { workspaceProjectRoutes, projectRoutes } from "./routes/projects";
import { sprintRoutes } from "./routes/sprints";
import { taskRoutes } from "./routes/tasks";
import { subTaskRoutes } from "./routes/subtasks";
import { relationRoutes } from "./routes/relations";
import { commentRoutes } from "./routes/comments";
import { attachmentRoutes } from "./routes/attachments";
import { notificationRoutes } from "./routes/notifications";
import { eventsRoutes } from "./routes/events";
import { aiRoutes } from "./routes/ai";
import { startDueDateSweeps } from "./notifications/schedule";

const app = new Hono<{ Variables: AppVariables }>();

app.onError(onError);
// Allow the web app (a separate origin) to call the API with the session cookie.
app.use("*", cors({ origin: env.WEB_URL, credentials: true }));
app.use("*", requestLogger);
app.use("*", sessionMiddleware);

// Better Auth owns everything under /api/auth (sign-up, sign-in, sessions, etc.).
app.on(["POST", "GET"], "/api/auth/*", (c) => auth.handler(c.req.raw));

app.get("/health", (c) => c.json({ status: "ok" }));

app.get("/health/db", async (c) => {
  try {
    await db.execute(sql`select 1`);
    return c.json({ status: "ok", db: "up" });
  } catch (error) {
    logger.error({ error }, "Database health check failed");
    return c.json({ status: "error", db: "down" }, 503);
  }
});

// A guarded route, used to confirm auth works. Real protected routes follow this pattern.
app.get("/me", requireAuth, (c) => c.json({ user: c.get("user") }));

// Tasks assigned to the current user across every project (the My Tasks view).
app.get("/me/tasks", requireAuth, async (c) => {
  return c.json(await listTasksAssignedTo(getUser(c).id));
});

app.route("/workspaces", workspaceRoutes);
app.route("/workspaces/:workspaceId/invitations", invitationRoutes);
app.route("/workspaces/:workspaceId/projects", workspaceProjectRoutes);
app.route("/invitations", acceptInvitationRoutes);
app.route("/projects", projectRoutes);
app.route("/projects/:projectId/sprints", sprintRoutes);
app.route("/projects/:projectId/tasks", taskRoutes);
app.route("/projects/:projectId/tasks/:taskId/subtasks", subTaskRoutes);
app.route("/projects/:projectId/tasks/:taskId/relations", relationRoutes);
app.route("/projects/:projectId/tasks/:taskId/comments", commentRoutes);
app.route("/projects/:projectId/tasks/:taskId/attachments", attachmentRoutes);
app.route("/notifications", notificationRoutes);
app.route("/events", eventsRoutes);
app.route("/ai", aiRoutes);

// Background: notify assignees about due-soon and overdue tasks.
startDueDateSweeps();

logger.info({ port: env.PORT }, "API server starting");

export default {
  port: env.PORT,
  fetch: app.fetch,
};
