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

// Sprint planner: a sprint goal in (backlog + capacity come from the project, server-side).
export const sprintPlanSchema = z.object({
  goal: z.string().min(1).max(1000),
});

// What the planner returns: which backlog tasks to pull in, and why. taskIds are plain strings
// from the model and are validated against the real backlog server-side.
export const sprintPlanSuggestionSchema = z.object({
  taskIds: z.array(z.string()),
  reasoning: z.string().min(1),
});

export type SprintPlanInput = z.infer<typeof sprintPlanSchema>;
export type SprintPlanSuggestion = z.infer<typeof sprintPlanSuggestionSchema>;

export type TaskIdeaInput = z.infer<typeof taskIdeaSchema>;
export type TaskSuggestion = z.infer<typeof taskSuggestionSchema>;
export type ExpandDescriptionInput = z.infer<typeof expandDescriptionSchema>;
