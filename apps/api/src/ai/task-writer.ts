import { taskSuggestionSchema, type TaskSuggestion } from "@cadence/types";
import { generateAIObject, generateAIText } from "./client";

// Turn a rough one-line idea into a structured, ready-to-create task. Returns a suggestion the
// client can edit and save — nothing is persisted here.
const WRITER_SYSTEM =
  "You are a product assistant for a small software engineering team. Turn a rough idea into a " +
  "single, well-structured task. Keep the title short and imperative. Write a clear, concrete " +
  "description. Acceptance criteria must be specific, testable bullet points. Don't invent scope " +
  "beyond the idea.";

export function writeTask(idea: string): Promise<TaskSuggestion> {
  return generateAIObject({
    system: WRITER_SYSTEM,
    prompt: `Rough idea:\n${idea}`,
    schema: taskSuggestionSchema,
  });
}

// Expand a terse task description into something a teammate can act on. Preserves intent; returns
// prose (markdown allowed). A suggestion, not a save.
const EXPANDER_SYSTEM =
  "You expand a terse task description into clear, actionable detail a teammate can act on. " +
  "Preserve the original intent and don't invent scope. Return only the expanded description " +
  "(markdown allowed), with no preamble.";

export function expandDescription(input: {
  title?: string;
  description: string;
}): Promise<string> {
  const context = input.title ? `Task title: ${input.title}\n\n` : "";
  return generateAIText({
    system: EXPANDER_SYSTEM,
    prompt: `${context}Current description:\n${input.description}`,
  });
}
