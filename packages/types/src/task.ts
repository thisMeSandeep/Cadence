import { z } from "zod";
import { taskStatusSchema, prioritySchema, taskSizeSchema } from "./enums";

// One field set, reused: create requires title; update is the same fields, all optional.
// Nullable fields can be cleared on update (e.g. unassign by sending assigneeId: null).
const fields = {
  title: z.string().min(1).max(200),
  description: z.string().max(10000).nullable().optional(),
  status: taskStatusSchema.optional(),
  priority: prioritySchema.optional(),
  size: taskSizeSchema.nullable().optional(),
  assigneeId: z.string().nullable().optional(),
  sprintId: z.uuid().nullable().optional(),
  dueDate: z.iso.date().nullable().optional(),
  isBlocked: z.boolean().optional(),
  blockerNote: z.string().max(2000).nullable().optional(),
};

export const createTaskSchema = z.object(fields);
export const updateTaskSchema = z.object(fields).partial();

// Move a task into a sprint, or back to the backlog with null.
export const moveTaskSchema = z.object({
  sprintId: z.uuid().nullable(),
});

export const taskFilterSchema = z.object({
  assigneeId: z.string().optional(),
  status: taskStatusSchema.optional(),
  priority: prioritySchema.optional(),
  sprintId: z.uuid().optional(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type MoveTaskInput = z.infer<typeof moveTaskSchema>;
export type TaskFilter = z.infer<typeof taskFilterSchema>;
