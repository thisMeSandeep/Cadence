import { z } from "zod";
import { sprintStatusSchema } from "./enums";

export const createSprintSchema = z.object({
  name: z.string().min(1).max(100),
  goal: z.string().max(2000).optional(),
  startDate: z.iso.date().optional(),
  endDate: z.iso.date().optional(),
  capacity: z.number().int().nonnegative().optional(),
  retroNotes: z.string().max(5000).optional(),
  status: sprintStatusSchema.optional(),
});

export const updateSprintSchema = createSprintSchema.partial();

export type CreateSprintInput = z.infer<typeof createSprintSchema>;
export type UpdateSprintInput = z.infer<typeof updateSprintSchema>;
