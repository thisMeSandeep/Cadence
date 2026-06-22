import { z } from "zod";

export const createSubTaskSchema = z.object({
  title: z.string().min(1).max(200),
});

export const toggleSubTaskSchema = z.object({
  isDone: z.boolean(),
});

export const reorderSubTasksSchema = z.object({
  ids: z.array(z.uuid()).min(1),
});

export type CreateSubTaskInput = z.infer<typeof createSubTaskSchema>;
export type ToggleSubTaskInput = z.infer<typeof toggleSubTaskSchema>;
export type ReorderSubTasksInput = z.infer<typeof reorderSubTasksSchema>;
