import { z } from "zod";
import { workspaceRoleSchema } from "./enums";

export const createInvitationSchema = z.object({
  email: z.email(),
  role: workspaceRoleSchema.default("member"),
});

export const acceptInvitationSchema = z.object({
  token: z.string().min(1),
});

export type CreateInvitationInput = z.infer<typeof createInvitationSchema>;
export type AcceptInvitationInput = z.infer<typeof acceptInvitationSchema>;
