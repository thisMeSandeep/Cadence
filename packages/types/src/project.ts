import { z } from "zod";
import { projectRoleSchema } from "./enums";

const key = z
  .string()
  .regex(/^[A-Z][A-Z0-9]{1,9}$/, "2-10 uppercase letters/numbers, starting with a letter");

// A project icon is stored as a short slug (e.g. "rocket"); the web app's icon
// config maps it to a concrete Iconify name. Format-only here so the icon set can
// grow/shrink in that one config without a schema change.
const icon = z.string().regex(/^[a-z0-9-]{1,40}$/, "Invalid icon");

export const createProjectSchema = z.object({
  name: z.string().min(1).max(100),
  key,
  description: z.string().max(2000).optional(),
  icon: icon.optional(),
});

export const updateProjectSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  key: key.optional(),
  description: z.string().max(2000).optional(),
  icon: icon.optional(),
});

export const addProjectMemberSchema = z.object({
  userId: z.string().min(1),
  role: projectRoleSchema.default("developer"),
});

export const updateProjectMemberRoleSchema = z.object({
  role: projectRoleSchema,
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type AddProjectMemberInput = z.infer<typeof addProjectMemberSchema>;
export type UpdateProjectMemberRoleInput = z.infer<typeof updateProjectMemberRoleSchema>;
