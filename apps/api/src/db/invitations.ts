import { and, eq } from "drizzle-orm";
import { invitations, workspaceMembers } from "@cadence/db";
import type { WorkspaceRole } from "@cadence/types";
import { db } from "./client";

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export async function createInvitation(input: {
  workspaceId: string;
  email: string;
  role: WorkspaceRole;
}) {
  const [invitation] = await db
    .insert(invitations)
    .values({
      workspaceId: input.workspaceId,
      email: input.email,
      role: input.role,
      token: crypto.randomUUID(),
      expiresAt: new Date(Date.now() + INVITE_TTL_MS),
    })
    .returning();
  if (!invitation) throw new Error("Failed to create invitation");
  return invitation;
}

export async function getInvitationByToken(token: string) {
  const [invitation] = await db
    .select()
    .from(invitations)
    .where(eq(invitations.token, token))
    .limit(1);
  return invitation;
}

export function listPendingInvitations(workspaceId: string) {
  return db
    .select()
    .from(invitations)
    .where(
      and(eq(invitations.workspaceId, workspaceId), eq(invitations.status, "pending")),
    );
}

// Marks an invitation revoked, scoped to its workspace. Returns the row if it existed.
export async function revokeInvitation(workspaceId: string, invitationId: string) {
  const [invitation] = await db
    .update(invitations)
    .set({ status: "revoked" })
    .where(and(eq(invitations.id, invitationId), eq(invitations.workspaceId, workspaceId)))
    .returning();
  return invitation;
}

// Adds the user to the workspace (idempotent) and marks the invitation accepted, in one tx.
export async function acceptInvitation(input: {
  invitationId: string;
  workspaceId: string;
  userId: string;
  role: WorkspaceRole;
}) {
  return db.transaction(async (tx) => {
    await tx
      .insert(workspaceMembers)
      .values({ workspaceId: input.workspaceId, userId: input.userId, role: input.role })
      .onConflictDoNothing();
    await tx
      .update(invitations)
      .set({ status: "accepted" })
      .where(eq(invitations.id, input.invitationId));

    const [membership] = await tx
      .select()
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, input.workspaceId),
          eq(workspaceMembers.userId, input.userId),
        ),
      )
      .limit(1);
    return membership;
  });
}
