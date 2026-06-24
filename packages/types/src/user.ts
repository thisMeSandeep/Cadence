import { z } from "zod";

// Preset statuses a user can set. Presentation (icon + label) lives on the web
// side; this is just the canonical set + validation.
export const USER_STATUSES = [
  "available",
  "focusing",
  "meeting",
  "travelling",
  "sick",
  "vacation",
  "remote",
  "dnd",
] as const;

export const userStatusSchema = z.enum(USER_STATUSES);
export type UserStatus = z.infer<typeof userStatusSchema>;

// Max avatar upload size (2 MB — avatars should be small).
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

// Editable profile fields. `null` clears an optional field; omitting it leaves
// it unchanged.
export const updateProfileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  bio: z.string().max(500).nullable().optional(),
  jobTitle: z.string().max(100).nullable().optional(),
  pronouns: z.string().max(40).nullable().optional(),
  location: z.string().max(100).nullable().optional(),
  status: userStatusSchema.nullable().optional(),
  statusMessage: z.string().max(140).nullable().optional(),
  statusClearAt: z.iso.datetime().nullable().optional(),
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
