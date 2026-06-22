import { logger } from "@cadence/logger";
import type { Task, Notification } from "@cadence/db";
import { listProjectAudience } from "../db/projects";
import { publishToUsers } from "./sse";

// Bridges domain events to the SSE layer. Everything here is best-effort: a failure is logged but
// never thrown into the request, so a publishing problem can't break a write that already succeeded.

export type BoardAction = "created" | "updated" | "moved" | "deleted";

// Push a board change to everyone who can see the project (D1 audience). Used for the live board.
export async function publishTaskEvent(action: BoardAction, task: Task): Promise<void> {
  try {
    const audience = await listProjectAudience(task.projectId);
    await publishToUsers(audience, { event: "board", data: { action, task } });
  } catch (error) {
    logger.error({ error, taskId: task.id, action }, "failed to publish board event");
  }
}

// Push freshly created notifications to their recipients, live.
export async function publishNotifications(rows: Notification[]): Promise<void> {
  try {
    for (const n of rows) {
      await publishToUsers([n.userId], { event: "notification", data: n });
    }
  } catch (error) {
    logger.error({ error }, "failed to publish notifications");
  }
}
