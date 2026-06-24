import { and, eq, ne, gte, lte, lt, isNull, isNotNull, sql, getTableColumns } from "drizzle-orm";
import { tasks, projects, workspaces, subTasks } from "@cadence/db";
import type { CreateTaskInput, UpdateTaskInput, TaskFilter } from "@cadence/types";
import { db } from "./client";

// Sub-task roll-up per task. A grouped subquery we left-join, not a correlated
// subquery: sub_tasks also has an `id` column, so a correlated `where task_id = id`
// collides on the shared name. ::int because postgres count() is a bigint (string).
const subTaskCounts = db
  .select({
    taskId: subTasks.taskId,
    total: sql<number>`count(*)::int`.as("sub_task_total"),
    done: sql<number>`count(*) filter (where ${subTasks.isDone})::int`.as("sub_task_done"),
  })
  .from(subTasks)
  .groupBy(subTasks.taskId)
  .as("sub_task_counts");

const subTaskTotal = sql<number>`coalesce(${subTaskCounts.total}, 0)`;
const subTaskDone = sql<number>`coalesce(${subTaskCounts.done}, 0)`;

// Every task assigned to the user, across all projects, with the project + the
// workspace slug so the UI can group them and link to each task in context.
// Being the assignee implies access, so no extra scoping is needed.
export function listTasksAssignedTo(userId: string) {
  return db
    .select({
      ...getTableColumns(tasks),
      subTaskTotal,
      subTaskDone,
      projectKey: projects.key,
      projectName: projects.name,
      workspaceSlug: workspaces.slug,
    })
    .from(tasks)
    .innerJoin(projects, eq(tasks.projectId, projects.id))
    .innerJoin(workspaces, eq(projects.workspaceId, workspaces.id))
    .leftJoin(subTaskCounts, eq(subTaskCounts.taskId, tasks.id))
    .where(eq(tasks.assigneeId, userId));
}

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
  return db
    .select({ ...getTableColumns(tasks), subTaskTotal, subTaskDone })
    .from(tasks)
    .leftJoin(subTaskCounts, eq(subTaskCounts.taskId, tasks.id))
    .where(and(...conditions));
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

// Assigned, unfinished tasks due between today and `through` (inclusive) — the due-soon sweep.
// Dates are 'YYYY-MM-DD' strings, matching the date column.
export function listTasksDueBetween(today: string, through: string) {
  return db
    .select()
    .from(tasks)
    .where(
      and(
        isNotNull(tasks.assigneeId),
        ne(tasks.status, "done"),
        gte(tasks.dueDate, today),
        lte(tasks.dueDate, through),
      ),
    );
}

// Assigned, unfinished tasks whose due date has already passed — the overdue sweep.
export function listOverdueTasks(today: string) {
  return db
    .select()
    .from(tasks)
    .where(
      and(isNotNull(tasks.assigneeId), ne(tasks.status, "done"), lt(tasks.dueDate, today)),
    );
}

export async function deleteTaskInProject(projectId: string, taskId: string) {
  const [deleted] = await db
    .delete(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.projectId, projectId)))
    .returning();
  return deleted;
}
