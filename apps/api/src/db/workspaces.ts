import { and, eq, getTableColumns } from "drizzle-orm";
import { workspaces, workspaceMembers, user } from "@cadence/db";
import type { WorkspaceRole } from "@cadence/types";
import { db } from "./client";

// Create a workspace and make the creator its admin, in one transaction.
export async function createWorkspace(input: {
  name: string;
  slug: string;
  description?: string;
  ownerId: string;
}) {
  return db.transaction(async (tx) => {
    const [workspace] = await tx
      .insert(workspaces)
      .values({
        name: input.name,
        slug: input.slug,
        description: input.description,
        ownerId: input.ownerId,
      })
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

// A workspace's members with their user profile and role.
export function listWorkspaceMembers(workspaceId: string) {
  return db
    .select({
      userId: workspaceMembers.userId,
      role: workspaceMembers.role,
      name: user.name,
      email: user.email,
      image: user.image,
      joinedAt: workspaceMembers.createdAt,
    })
    .from(workspaceMembers)
    .innerJoin(user, eq(workspaceMembers.userId, user.id))
    .where(eq(workspaceMembers.workspaceId, workspaceId));
}

export async function updateMemberRole(
  workspaceId: string,
  userId: string,
  role: WorkspaceRole,
) {
  const [membership] = await db
    .update(workspaceMembers)
    .set({ role })
    .where(
      and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId)),
    )
    .returning();
  return membership;
}

// Removes a member, scoped to the workspace. Returns the row if it existed.
export async function removeMember(workspaceId: string, userId: string) {
  const [removed] = await db
    .delete(workspaceMembers)
    .where(
      and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId)),
    )
    .returning();
  return removed;
}

export async function updateWorkspace(
  id: string,
  patch: { name?: string; slug?: string; description?: string },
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
