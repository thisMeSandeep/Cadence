import { SIZE_POINTS, sprintPlanSuggestionSchema, type SprintPlanSuggestion } from "@cadence/types";
import type { Task } from "@cadence/db";
import { generateAIObject } from "./client";

// Capacity figures from getSprintCapacity. `remaining` is null when the sprint has no set capacity.
type Capacity = { capacity: number | null; committed: number; remaining: number | null };

function points(size: Task["size"]): number {
  return size ? SIZE_POINTS[size] : 0;
}

const PLANNER_SYSTEM =
  "You are a sprint planning assistant for a small software engineering team. Given a sprint goal, " +
  "the remaining capacity (in story points), and the backlog, choose the backlog tasks that best " +
  "serve the goal without exceeding the remaining capacity. Prefer higher-priority tasks and a " +
  "focused, coherent set over cramming in points. Only choose from the provided task ids. Explain " +
  "your selection briefly. You suggest; the user confirms.";

// Suggest which backlog tasks to pull into a sprint. The model's choices are then reconciled
// against reality and capacity server-side, so the returned set always references real backlog
// tasks and never exceeds the remaining capacity — regardless of what the model produced.
export async function planSprint(input: {
  goal: string;
  backlog: Task[];
  capacity: Capacity;
}): Promise<SprintPlanSuggestion> {
  const { goal, backlog, capacity } = input;
  if (backlog.length === 0) {
    return { taskIds: [], reasoning: "The backlog is empty — there are no tasks to pull in." };
  }

  const catalogue = backlog
    .map((t) => {
      const desc = t.description ? ` — ${t.description.slice(0, 200)}` : "";
      return `- id=${t.id} | priority=${t.priority} | size=${t.size ?? "unsized"} (${points(t.size)} pts) | ${t.title}${desc}`;
    })
    .join("\n");

  const budget =
    capacity.remaining === null
      ? "no fixed capacity set — keep the selection focused and realistic"
      : `${capacity.remaining} story points remaining (total capacity ${capacity.capacity}, already committed ${capacity.committed})`;

  const suggestion = await generateAIObject({
    system: PLANNER_SYSTEM,
    prompt: `Sprint goal:\n${goal}\n\nRemaining capacity: ${budget}\n\nBacklog:\n${catalogue}\n\nSelect the backlog task ids to pull into this sprint.`,
    schema: sprintPlanSuggestionSchema,
  });

  // Reconcile: keep only real, unique backlog tasks, and stop once capacity is reached.
  const byId = new Map(backlog.map((t) => [t.id, t]));
  const seen = new Set<string>();
  const taskIds: string[] = [];
  let used = 0;
  for (const id of suggestion.taskIds) {
    const task = byId.get(id);
    if (!task || seen.has(id)) continue;
    const cost = points(task.size);
    if (capacity.remaining !== null && used + cost > capacity.remaining) continue;
    seen.add(id);
    taskIds.push(id);
    used += cost;
  }

  return { taskIds, reasoning: suggestion.reasoning };
}
