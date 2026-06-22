import {
  TASK_STATUSES,
  SIZE_POINTS,
  type TaskStatus,
  type TaskSize,
} from "@cadence/types";
import { listSprintTasks } from "./tasks";
import { getSprintInProject } from "./sprints";

function points(size: TaskSize | null) {
  return size ? SIZE_POINTS[size] : 0;
}

// Task counts by status for a sprint, plus totals.
export async function getSprintProgress(projectId: string, sprintId: string) {
  const tasks = await listSprintTasks(projectId, sprintId);
  const byStatus = Object.fromEntries(TASK_STATUSES.map((s) => [s, 0])) as Record<
    TaskStatus,
    number
  >;
  for (const task of tasks) byStatus[task.status] += 1;
  return { total: tasks.length, done: byStatus.done, byStatus };
}

// Committed effort (sum of sized tasks) against the sprint's capacity.
export async function getSprintCapacity(projectId: string, sprintId: string) {
  const sprint = await getSprintInProject(projectId, sprintId);
  if (!sprint) return null;
  const tasks = await listSprintTasks(projectId, sprintId);
  const committed = tasks.reduce((sum, task) => sum + points(task.size), 0);
  const capacity = sprint.capacity;
  return {
    capacity,
    committed,
    remaining: capacity === null ? null : capacity - committed,
  };
}

// Task count and committed points per assignee (null = unassigned).
export async function getSprintWorkload(projectId: string, sprintId: string) {
  const tasks = await listSprintTasks(projectId, sprintId);
  const byAssignee = new Map<string | null, { taskCount: number; points: number }>();
  for (const task of tasks) {
    const key = task.assigneeId ?? null;
    const entry = byAssignee.get(key) ?? { taskCount: 0, points: 0 };
    entry.taskCount += 1;
    entry.points += points(task.size);
    byAssignee.set(key, entry);
  }
  return [...byAssignee].map(([assigneeId, value]) => ({ assigneeId, ...value }));
}
