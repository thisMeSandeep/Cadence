import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { notifications, type NewNotification } from "@cadence/db";
import type { NotificationType } from "@cadence/types";
import { db } from "./client";

// Persist a batch of notifications (one row per recipient). Returns the inserted rows.
export async function insertNotifications(rows: NewNotification[]) {
  if (rows.length === 0) return [];
  return db.insert(notifications).values(rows).returning();
}

// A user's notifications, newest first. Optionally only unread, optionally limited.
export function listNotifications(
  userId: string,
  opts: { unreadOnly?: boolean; limit?: number } = {},
) {
  const conditions = [eq(notifications.userId, userId)];
  if (opts.unreadOnly) conditions.push(isNull(notifications.readAt));
  const query = db
    .select()
    .from(notifications)
    .where(and(...conditions))
    .orderBy(desc(notifications.createdAt));
  return opts.limit ? query.limit(opts.limit) : query;
}

// Mark one notification read (scoped to its owner). Returns the row, or undefined if not theirs.
export async function markNotificationRead(userId: string, id: string) {
  const [row] = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
    .returning();
  return row;
}

// Mark all of a user's unread notifications read. Returns how many were updated.
export async function markAllNotificationsRead(userId: string) {
  const rows = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)))
    .returning({ id: notifications.id });
  return rows.length;
}

// The set of "<userId>:<taskId>" pairs already notified-and-unread for the given types. The
// due-date sweep uses this to avoid re-notifying the same task every run.
export async function unreadTaskKeysByType(types: NotificationType[]) {
  const rows = await db
    .select({
      userId: notifications.userId,
      taskId: sql<string | null>`${notifications.data}->>'taskId'`,
    })
    .from(notifications)
    .where(and(inArray(notifications.type, types), isNull(notifications.readAt)));
  const keys = new Set<string>();
  for (const r of rows) if (r.taskId) keys.add(`${r.userId}:${r.taskId}`);
  return keys;
}
