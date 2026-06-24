import { z } from "zod";
import { workspaceRoleSchema } from "./enums";

const slug = z
  .string()
  .min(1)
  .max(50)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Must be lowercase letters, numbers, and hyphens");

export const createWorkspaceSchema = z.object({
  name: z.string().min(1).max(100),
  slug,
  description: z.string().max(2000).optional(),
});

export const updateWorkspaceSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  slug: slug.optional(),
  description: z.string().max(2000).optional(),
});

export const updateMemberRoleSchema = z.object({
  role: workspaceRoleSchema,
});

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;
export type UpdateWorkspaceInput = z.infer<typeof updateWorkspaceSchema>;
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;
