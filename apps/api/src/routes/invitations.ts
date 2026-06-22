import { Hono } from "hono";
import { createInvitationSchema, acceptInvitationSchema } from "@cadence/types";
import {
  createInvitation,
  getInvitationByToken,
  listPendingInvitations,
  revokeInvitation,
  acceptInvitation,
} from "../db/invitations";
import { getWorkspace } from "../db/workspaces";
import { getUserByEmail } from "../db/users";
import { notify } from "../notifications/create";
import { sendInvitationEmail } from "../lib/email";
import { validate } from "../lib/validate";
import { HttpError } from "../lib/http-error";
import { requireAuth, getUser } from "../middleware/session";
import { requireWorkspaceAdmin } from "../middleware/authorize";
import type { AppVariables } from "../middleware/session";

// Mounted at /workspaces/:workspaceId/invitations — all admin-only.
export const invitationRoutes = new Hono<{ Variables: AppVariables }>();

function workspaceId(c: { req: { param: (n: string) => string | undefined } }) {
  const id = c.req.param("workspaceId");
  if (!id) throw new HttpError(400, "Missing workspace id");
  return id;
}

// Create an invite and email the join link.
invitationRoutes.post(
  "/",
  requireWorkspaceAdmin,
  validate("json", createInvitationSchema),
  async (c) => {
    const id = workspaceId(c);
    const { email, role } = c.req.valid("json");
    const invitation = await createInvitation({ workspaceId: id, email, role });
    const workspace = await getWorkspace(id);
    await sendInvitationEmail({
      to: email,
      workspaceName: workspace?.name ?? "a workspace",
      token: invitation.token,
    });
    // If the invitee already has an account, give them an in-app notification too.
    const existing = await getUserByEmail(email);
    if (existing) {
      await notify({
        type: "invitation",
        workspaceId: id,
        invitationId: invitation.id,
        recipientUserId: existing.id,
      });
    }
    return c.json(invitation, 201);
  },
);

// List pending invitations.
invitationRoutes.get("/", requireWorkspaceAdmin, async (c) => {
  return c.json(await listPendingInvitations(workspaceId(c)));
});

// Revoke a pending invitation.
invitationRoutes.delete("/:invitationId", requireWorkspaceAdmin, async (c) => {
  const revoked = await revokeInvitation(workspaceId(c), c.req.param("invitationId"));
  if (!revoked) throw new HttpError(404, "Invitation not found");
  return c.body(null, 204);
});

// Mounted at /invitations — the accept endpoint, used by any logged-in user.
export const acceptInvitationRoutes = new Hono<{ Variables: AppVariables }>();

acceptInvitationRoutes.post(
  "/accept",
  requireAuth,
  validate("json", acceptInvitationSchema),
  async (c) => {
    const user = getUser(c);
    const invitation = await getInvitationByToken(c.req.valid("json").token);

    if (!invitation || invitation.status !== "pending") {
      throw new HttpError(404, "Invitation not found");
    }
    if (invitation.expiresAt < new Date()) {
      throw new HttpError(410, "Invitation expired");
    }
    if (invitation.email.toLowerCase() !== user.email.toLowerCase()) {
      throw new HttpError(403, "This invitation is for a different email");
    }

    const membership = await acceptInvitation({
      invitationId: invitation.id,
      workspaceId: invitation.workspaceId,
      userId: user.id,
      role: invitation.role,
    });
    return c.json(membership, 201);
  },
);
