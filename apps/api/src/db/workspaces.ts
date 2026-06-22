import { and, eq, getTableColumns } from "drizzle-orm";
import { workspaces, workspaceMembers } from "@cadence/db";
import { db } from "./client";

// Create a workspace and make the creator its admin, in one transaction.
export async function createWorkspace(input: {
  name: string;
  slug: string;
  ownerId: string;
}) {
  return db.transaction(async (tx) => {
    const [workspace] = await tx
      .insert(workspaces)
      .values({ name: input.name, slug: input.slug, ownerId: input.ownerId })
      .returning();
    if (!workspace) throw new Error("Failed to create workspace");

    await tx.insert(workspaceMembers).values({
      workspaceId: workspace.id,
      userId: input.ownerId,
      role: "admin",
    });
    return workspace;
  });
}

// Workspaces the user belongs to, each with the user's role.
export function listWorkspacesForUser(userId: string) {
  return db
    .select({ ...getTableColumns(workspaces), role: workspaceMembers.role })
    .from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
    .where(eq(workspaceMembers.userId, userId));
}

export async function getWorkspace(id: string) {
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.id, id))
    .limit(1);
  return workspace;
}

export async function getWorkspaceMembership(workspaceId: string, userId: string) {
  const [membership] = await db
    .select()
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.userId, userId),
      ),
    )
    .limit(1);
  return membership;
}

// The user ids of a workspace's admins (used to resolve who can see a project, per D1).
export async function listWorkspaceAdminIds(workspaceId: string) {
  const rows = await db
    .select({ userId: workspaceMembers.userId })
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.role, "admin")));
  return rows.map((r) => r.userId);
}

export async function updateWorkspace(
  id: string,
  patch: { name?: string; slug?: string },
) {
  const [workspace] = await db
    .update(workspaces)
    .set(patch)
    .where(eq(workspaces.id, id))
    .returning();
  return workspace;
}

export async function deleteWorkspace(id: string) {
  await db.delete(workspaces).where(eq(workspaces.id, id));
}
