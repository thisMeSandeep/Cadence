import type { Sprint, Task } from "@cadence/db";
import { generateAIText } from "./client";

// Both digests are built from real sprint tasks, never free-form user input. Each task is rendered
// as one factual line so the model summarizes rather than invents.
function formatTasks(tasks: Task[]): string {
  if (tasks.length === 0) return "(no tasks in this sprint)";
  return tasks
    .map((t) => {
      const blocked = t.isBlocked ? " [BLOCKED]" : "";
      const note = t.isBlocked && t.blockerNote ? ` — blocker: ${t.blockerNote}` : "";
      return `- [${t.status}]${blocked} ${t.title} (priority: ${t.priority})${note}`;
    })
    .join("\n");
}

const STANDUP_SYSTEM =
  "You write a concise, paste-ready standup digest for a small software team. Organize into three " +
  "short sections with bullet points: In progress, Blocked, and Shipped (done). Be strictly " +
  "factual — only use the tasks provided, never invent work. If a section has nothing, say so in " +
  "one line. No preamble.";

export function standupDigest(input: { sprint: Sprint; tasks: Task[] }): Promise<string> {
  return generateAIText({
    system: STANDUP_SYSTEM,
    prompt: `Sprint: ${input.sprint.name}\n\nTasks:\n${formatTasks(input.tasks)}`,
  });
}

const SUMMARY_SYSTEM =
  "You write a recap of a completed sprint for a small software team. Cover what was delivered " +
  "(done tasks), what slipped (everything not done), and notable themes across the work. Be " +
  "strictly factual — only use the tasks provided, never invent work. Keep it concise and " +
  "paste-ready. No preamble.";

export function sprintSummary(input: { sprint: Sprint; tasks: Task[] }): Promise<string> {
  return generateAIText({
    system: SUMMARY_SYSTEM,
    prompt: `Sprint: ${input.sprint.name} (status: ${input.sprint.status})\n\nTasks:\n${formatTasks(input.tasks)}`,
  });
}
