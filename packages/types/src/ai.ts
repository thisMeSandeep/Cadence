import { z } from "zod";

// AI inputs and the shapes AI returns. Suggestions only — the client decides whether to save them,
// so these are never the task table's shape (acceptanceCriteria isn't a column, for instance).

// Task writer: a rough one-line idea in.
export const taskIdeaSchema = z.object({
  idea: z.string().min(1).max(500),
});

// The structured task the writer returns (title/description reuse the task field limits).
export const taskSuggestionSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(10000),
  acceptanceCriteria: z.array(z.string().min(1).max(500)).min(1).max(10),
});

// Description expander: an existing task's terse text in (title optional, for context).
export const expandDescriptionSchema = z.object({
  title: z.string().max(200).optional(),
  description: z.string().min(1).max(10000),
});

export type TaskIdeaInput = z.infer<typeof taskIdeaSchema>;
export type TaskSuggestion = z.infer<typeof taskSuggestionSchema>;
export type ExpandDescriptionInput = z.infer<typeof expandDescriptionSchema>;
