import { Hono } from "hono";
import { notificationQuerySchema } from "@cadence/types";
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../db/notifications";
import { validate } from "../lib/validate";
import { HttpError } from "../lib/http-error";
import { requireAuth, getUser } from "../middleware/session";
import type { AppVariables } from "../middleware/session";

// Mounted at /notifications — a user only ever sees and manages their own.
export const notificationRoutes = new Hono<{ Variables: AppVariables }>();

notificationRoutes.get("/", requireAuth, validate("query", notificationQuerySchema), async (c) => {
  const { unread, limit } = c.req.valid("query");
  return c.json(await listNotifications(getUser(c).id, { unreadOnly: unread, limit }));
});

// Mark all of the user's notifications read. Registered before /:id so the static path wins.
notificationRoutes.post("/read-all", requireAuth, async (c) => {
  const count = await markAllNotificationsRead(getUser(c).id);
  return c.json({ updated: count });
});

// Mark a single notification read.
notificationRoutes.post("/:id/read", requireAuth, async (c) => {
  const row = await markNotificationRead(getUser(c).id, c.req.param("id"));
  if (!row) throw new HttpError(404, "Notification not found");
  return c.json(row);
});
