import { and, eq, ne } from "drizzle-orm";
import { sprints } from "@cadence/db";
import type { CreateSprintInput, UpdateSprintInput } from "@cadence/types";
import { db } from "./client";

export async function createSprint(projectId: string, input: CreateSprintInput) {
  const [sprint] = await db
    .insert(sprints)
    .values({ ...input, projectId })
    .returning();
  if (!sprint) throw new Error("Failed to create sprint");
  return sprint;
}

export function listSprints(projectId: string) {
  return db.select().from(sprints).where(eq(sprints.projectId, projectId));
}

// Another active sprint in this project, excluding the given one (the "one active
// sprint" convention). Used to reject starting a second active sprint.
export async function getOtherActiveSprint(projectId: string, exceptSprintId: string) {
  const [sprint] = await db
    .select()
    .from(sprints)
    .where(
      and(
        eq(sprints.projectId, projectId),
        eq(sprints.status, "active"),
        ne(sprints.id, exceptSprintId),
      ),
    )
    .limit(1);
  return sprint;
}

export async function getSprintInProject(projectId: string, sprintId: string) {
  const [sprint] = await db
    .select()
    .from(sprints)
    .where(and(eq(sprints.id, sprintId), eq(sprints.projectId, projectId)))
    .limit(1);
  return sprint;
}

export async function updateSprintInProject(
  projectId: string,
  sprintId: string,
  patch: UpdateSprintInput,
) {
  const [sprint] = await db
    .update(sprints)
    .set(patch)
    .where(and(eq(sprints.id, sprintId), eq(sprints.projectId, projectId)))
    .returning();
  return sprint;
}

export async function deleteSprintInProject(projectId: string, sprintId: string) {
  const [deleted] = await db
    .delete(sprints)
    .where(and(eq(sprints.id, sprintId), eq(sprints.projectId, projectId)))
    .returning();
  return deleted;
}
