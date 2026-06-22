import { z } from "zod";
import { relationTypeSchema } from "./enums";

export const createRelationSchema = z.object({
  targetTaskId: z.uuid(),
  type: relationTypeSchema,
});

export type CreateRelationInput = z.infer<typeof createRelationSchema>;
