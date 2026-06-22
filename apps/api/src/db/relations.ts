import { and, eq, or } from "drizzle-orm";
import { taskRelations, tasks } from "@cadence/db";
import type { RelationType } from "@cadence/types";
import { db } from "./client";

// All directed relations among a project's tasks (used by the risk spotter to find conflicts).
export function listProjectRelations(projectId: string) {
  return db
    .select({
      sourceTaskId: taskRelations.sourceTaskId,
      targetTaskId: taskRelations.targetTaskId,
      type: taskRelations.type,
    })
    .from(taskRelations)
    .innerJoin(tasks, eq(taskRelations.sourceTaskId, tasks.id))
    .where(eq(tasks.projectId, projectId));
}

// Insert a directed relation. Returns undefined if the same one already exists.
export async function createRelation(
  sourceTaskId: string,
  targetTaskId: string,
  type: RelationType,
) {
  const [relation] = await db
    .insert(taskRelations)
    .values({ sourceTaskId, targetTaskId, type })
    .onConflictDoNothing()
    .returning();
  return relation;
}

// A task's relations from its own perspective, with the inverse derived (D2).
export async function listRelations(taskId: string) {
  const rows = await db
    .select()
    .from(taskRelations)
    .where(or(eq(taskRelations.sourceTaskId, taskId), eq(taskRelations.targetTaskId, taskId)));

  return rows.map((row) => {
    const outgoing = row.sourceTaskId === taskId;
    const relatedTaskId = outgoing ? row.targetTaskId : row.sourceTaskId;
    // "blocks" reverses to "blocked_by"; relates_to and duplicates are symmetric.
    const type = row.type === "blocks" && !outgoing ? "blocked_by" : row.type;
    return { id: row.id, type, relatedTaskId };
  });
}

// Delete a relation the task is part of (either side).
export async function deleteRelation(taskId: string, relationId: string) {
  const [deleted] = await db
    .delete(taskRelations)
    .where(
      and(
        eq(taskRelations.id, relationId),
        or(eq(taskRelations.sourceTaskId, taskId), eq(taskRelations.targetTaskId, taskId)),
      ),
    )
    .returning();
  return deleted;
}
