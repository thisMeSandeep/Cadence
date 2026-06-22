import { z } from "zod";
import type { TaskStatus } from "./enums";

// Query params for listing notifications.
export const notificationQuerySchema = z.object({
  unread: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export type NotificationQuery = z.infer<typeof notificationQuerySchema>;

// The payload stored on a notification (jsonb). It carries the ids the UI needs to render a
// message and link to the right place. Fields are optional because they vary by event type;
// each notification only fills the ones relevant to it.
export type NotificationData = {
  // Who triggered the event (absent for system events like due_soon/overdue).
  actorId?: string;
  projectId?: string;
  taskId?: string;
  commentId?: string;
  sprintId?: string;
  workspaceId?: string;
  invitationId?: string;
  status?: TaskStatus;
};
