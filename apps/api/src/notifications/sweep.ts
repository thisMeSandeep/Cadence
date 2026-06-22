import { logger } from "@cadence/logger";
import { listTasksDueBetween, listOverdueTasks } from "../db/tasks";
import { unreadTaskKeysByType } from "../db/notifications";
import { notify } from "./create";

// How many days ahead counts as "due soon".
const DUE_SOON_DAYS = 2;

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

// Scan for assigned, unfinished tasks that are due soon or overdue and notify their assignees.
// Time-based, so it's run on a schedule (see schedule.ts) rather than from a request. Skips tasks
// the assignee already has an unread notification for, so repeated runs don't pile up duplicates.
export async function sweepDueDates(now: Date = new Date()) {
  const today = isoDate(now);
  const through = isoDate(new Date(now.getTime() + DUE_SOON_DAYS * 86_400_000));

  const [dueSoon, overdue, dueSoonSeen, overdueSeen] = await Promise.all([
    listTasksDueBetween(today, through),
    listOverdueTasks(today),
    unreadTaskKeysByType(["due_soon"]),
    unreadTaskKeysByType(["overdue"]),
  ]);

  let sent = 0;
  for (const task of dueSoon) {
    if (!task.assigneeId || dueSoonSeen.has(`${task.assigneeId}:${task.id}`)) continue;
    await notify({ type: "due_soon", projectId: task.projectId, taskId: task.id, assigneeId: task.assigneeId });
    sent++;
  }
  for (const task of overdue) {
    if (!task.assigneeId || overdueSeen.has(`${task.assigneeId}:${task.id}`)) continue;
    await notify({ type: "overdue", projectId: task.projectId, taskId: task.id, assigneeId: task.assigneeId });
    sent++;
  }

  logger.info({ dueSoon: dueSoon.length, overdue: overdue.length, sent }, "due-date sweep complete");
  return sent;
}
