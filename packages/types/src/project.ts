import { z } from "zod";
import { projectRoleSchema } from "./enums";

const key = z
  .string()
  .regex(/^[A-Z][A-Z0-9]{1,9}$/, "2-10 uppercase letters/numbers, starting with a letter");

export const createProjectSchema = z.object({
  name: z.string().min(1).max(100),
  key,
  description: z.string().max(2000).optional(),
});

export const updateProjectSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  key: key.optional(),
  description: z.string().max(2000).optional(),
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
