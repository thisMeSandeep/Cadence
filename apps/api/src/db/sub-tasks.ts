import { and, asc, eq } from "drizzle-orm";
import { subTasks } from "@cadence/db";
import { db } from "./client";

export function listSubTasks(taskId: string) {
  return db
    .select()
    .from(subTasks)
    .where(eq(subTasks.taskId, taskId))
    .orderBy(asc(subTasks.position));
}

// Append a sub-task at the end of the task's checklist.
export async function addSubTask(taskId: string, title: string) {
  const existing = await db
    .select({ id: subTasks.id })
    .from(subTasks)
    .where(eq(subTasks.taskId, taskId));
  const [subTask] = await db
    .insert(subTasks)
    .values({ taskId, title, position: existing.length })
    .returning();
  if (!subTask) throw new Error("Failed to create sub-task");
  return subTask;
}

export async function setSubTaskDone(taskId: string, subTaskId: string, isDone: boolean) {
  const [subTask] = await db
    .update(subTasks)
    .set({ isDone })
    .where(and(eq(subTasks.id, subTaskId), eq(subTasks.taskId, taskId)))
    .returning();
  return subTask;
}

// Set each sub-task's position to its index in the given order.
export async function reorderSubTasks(taskId: string, ids: string[]) {
  await db.transaction(async (tx) => {
    for (const [index, id] of ids.entries()) {
      await tx
        .update(subTasks)
        .set({ position: index })
        .where(and(eq(subTasks.id, id), eq(subTasks.taskId, taskId)));
    }
  });
}

export async function deleteSubTask(taskId: string, subTaskId: string) {
  const [deleted] = await db
    .delete(subTasks)
    .where(and(eq(subTasks.id, subTaskId), eq(subTasks.taskId, taskId)))
    .returning();
  return deleted;
}
