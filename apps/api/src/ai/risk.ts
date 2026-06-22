import type { RelationType } from "@cadence/types";
import type { Task } from "@cadence/db";
import { generateAIText } from "./client";

// A task in_progress/in_review with no activity for this many days counts as "stuck".
const STALE_DAYS = 5;

export type RiskFlag = { taskId: string; title: string; status: string; reasons: string[] };
export type Conflict = {
  taskId: string;
  title: string;
  blockerTaskId: string;
  blockerTitle: string;
  message: string;
};

type Relation = { sourceTaskId: string; targetTaskId: string; type: RelationType };

function daysSince(date: Date, now: Date): number {
  return (now.getTime() - date.getTime()) / 86_400_000;
}

// Deterministic risk detection — overdue, unassigned-while-active, blocked, or stuck. One task can
// carry several reasons. Done tasks are never at risk.
export function computeRisks(tasks: Task[], now: Date): RiskFlag[] {
  const today = now.toISOString().slice(0, 10);
  const flags: RiskFlag[] = [];
  for (const t of tasks) {
    if (t.status === "done") continue;
    const reasons: string[] = [];
    if (t.dueDate && t.dueDate < today) reasons.push(`Overdue (due ${t.dueDate})`);
    if (!t.assigneeId && t.status !== "backlog") reasons.push("Unassigned while active");
    if (t.isBlocked) reasons.push(t.blockerNote ? `Blocked: ${t.blockerNote}` : "Blocked");
    if (
      (t.status === "in_progress" || t.status === "in_review") &&
      daysSince(t.updatedAt, now) >= STALE_DAYS
    ) {
      reasons.push(`Stuck in ${t.status} for ${Math.floor(daysSince(t.updatedAt, now))} days`);
    }
    if (reasons.length > 0) flags.push({ taskId: t.id, title: t.title, status: t.status, reasons });
  }
  return flags;
}

// Deterministic dependency-conflict detection. A "blocks" relation means source blocks target;
// it's a conflict when the blocked task is committed to a sprint while its blocker still sits in
// the backlog, unfinished (the product plan's example).
export function computeConflicts(tasks: Task[], relations: Relation[]): Conflict[] {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const conflicts: Conflict[] = [];
  for (const r of relations) {
    if (r.type !== "blocks") continue;
    const blocker = byId.get(r.sourceTaskId);
    const blocked = byId.get(r.targetTaskId);
    if (!blocker || !blocked) continue;
    if (blocked.sprintId && blocker.sprintId === null && blocker.status !== "done") {
      conflicts.push({
        taskId: blocked.id,
        title: blocked.title,
        blockerTaskId: blocker.id,
        blockerTitle: blocker.title,
        message: `"${blocked.title}" is in a sprint, but its blocker "${blocker.title}" is still in the backlog and not done.`,
      });
    }
  }
  return conflicts;
}

const RISK_SYSTEM =
  "You are a delivery-risk assistant for a small software team. You're given risk flags and " +
  "dependency conflicts that have already been detected. Write a short, prioritized briefing (a " +
  "few bullets) on what most threatens delivery and what to do about it. Be concise and factual — " +
  "only use what's provided. If nothing is provided, say things look healthy.";

// AI explanation layered on top of the deterministic findings — used only when AI is configured.
export function explainRisks(risks: RiskFlag[], conflicts: Conflict[]): Promise<string> {
  const risksText = risks.length
    ? risks.map((r) => `- ${r.title} [${r.status}]: ${r.reasons.join("; ")}`).join("\n")
    : "(none)";
  const conflictsText = conflicts.length
    ? conflicts.map((c) => `- ${c.message}`).join("\n")
    : "(none)";
  return generateAIText({
    system: RISK_SYSTEM,
    prompt: `Risk flags:\n${risksText}\n\nDependency conflicts:\n${conflictsText}`,
  });
}
