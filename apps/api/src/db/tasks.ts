import { and, eq, isNull } from "drizzle-orm";
import { tasks } from "@cadence/db";
import type { CreateTaskInput, UpdateTaskInput, TaskFilter } from "@cadence/types";
import { db } from "./client";

export async function createTask(
  projectId: string,
  reporterId: string,
  input: CreateTaskInput,
) {
  const [task] = await db
    .insert(tasks)
    .values({ ...input, projectId, reporterId })
    .returning();
  if (!task) throw new Error("Failed to create task");
  return task;
}

// List a project's tasks, optionally filtered by assignee, status, priority, and sprint.
export function listTasks(projectId: string, filter: TaskFilter) {
  const conditions = [eq(tasks.projectId, projectId)];
  if (filter.assigneeId) conditions.push(eq(tasks.assigneeId, filter.assigneeId));
  if (filter.status) conditions.push(eq(tasks.status, filter.status));
  if (filter.priority) conditions.push(eq(tasks.priority, filter.priority));
  if (filter.sprintId) conditions.push(eq(tasks.sprintId, filter.sprintId));
  return db.select().from(tasks).where(and(...conditions));
}

export async function getTaskInProject(projectId: string, taskId: string) {
  const [task] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.projectId, projectId)))
    .limit(1);
  return task;
}

export async function updateTaskInProject(
  projectId: string,
  taskId: string,
  patch: UpdateTaskInput,
) {
  const [task] = await db
    .update(tasks)
    .set(patch)
    .where(and(eq(tasks.id, taskId), eq(tasks.projectId, projectId)))
    .returning();
  return task;
}

// Tasks not committed to any sprint (the backlog).
export function listBacklog(projectId: string) {
  return db
    .select()
    .from(tasks)
    .where(and(eq(tasks.projectId, projectId), isNull(tasks.sprintId)));
}

export function listSprintTasks(projectId: string, sprintId: string) {
  return db
    .select()
    .from(tasks)
    .where(and(eq(tasks.projectId, projectId), eq(tasks.sprintId, sprintId)));
}

// Move a task into a sprint, or back to the backlog with null.
export async function setTaskSprint(
  projectId: string,
  taskId: string,
  sprintId: string | null,
) {
  const [task] = await db
    .update(tasks)
    .set({ sprintId })
    .where(and(eq(tasks.id, taskId), eq(tasks.projectId, projectId)))
    .returning();
  return task;
}

export async function deleteTaskInProject(projectId: string, taskId: string) {
  const [deleted] = await db
    .delete(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.projectId, projectId)))
    .returning();
  return deleted;
}
