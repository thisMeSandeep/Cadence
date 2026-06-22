import { desc, eq } from "drizzle-orm";
import { activity, type Task, type NewActivity } from "@cadence/db";
import { db } from "./client";

export async function recordActivity(
  taskId: string,
  actorId: string,
  type: string,
  data?: unknown,
) {
  await db.insert(activity).values({ taskId, actorId, type, data });
}

// Newest-first activity feed for a task.
export function listActivity(taskId: string) {
  return db
    .select()
    .from(activity)
    .where(eq(activity.taskId, taskId))
    .orderBy(desc(activity.createdAt));
}

// Compare a task before/after an update and record one entry per tracked change.
export async function recordTaskChanges(actorId: string, before: Task, after: Task) {
  const entries: NewActivity[] = [];
  const add = (type: string, data: unknown) =>
    entries.push({ taskId: after.id, actorId, type, data });

  if (before.status !== after.status)
    add("status_changed", { from: before.status, to: after.status });
  if (before.assigneeId !== after.assigneeId)
    add("assignee_changed", { from: before.assigneeId, to: after.assigneeId });
  if (before.priority !== after.priority)
    add("priority_changed", { from: before.priority, to: after.priority });
  if (before.isBlocked !== after.isBlocked)
    add(after.isBlocked ? "blocked" : "unblocked", { note: after.blockerNote });
  if (before.sprintId !== after.sprintId)
    add("sprint_changed", { from: before.sprintId, to: after.sprintId });
  if (before.dueDate !== after.dueDate)
    add("due_date_changed", { from: before.dueDate, to: after.dueDate });
  if (before.size !== after.size)
    add("size_changed", { from: before.size, to: after.size });
  if (before.title !== after.title)
    add("renamed", { from: before.title, to: after.title });

  if (entries.length > 0) await db.insert(activity).values(entries);
}
