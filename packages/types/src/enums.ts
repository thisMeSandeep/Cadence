import { z } from "zod";

// Canonical values for Cadence's fixed, opinionated enums. This is the single source of truth:
// packages/db builds its pgEnums from these arrays, and the Zod schemas below validate against them.
export const TASK_STATUSES = ["backlog", "todo", "in_progress", "in_review", "done"] as const;
export const PRIORITIES = ["critical", "high", "medium", "low"] as const;
export const TASK_SIZES = ["S", "M", "L", "XL"] as const;
export const WORKSPACE_ROLES = ["admin", "member"] as const;
export const PROJECT_ROLES = ["lead", "developer", "viewer"] as const;
export const RELATION_TYPES = ["blocks", "relates_to", "duplicates"] as const;
export const INVITATION_STATUSES = ["pending", "accepted", "revoked"] as const;
export const SPRINT_STATUSES = ["planned", "active", "completed"] as const;
// The events a user can be notified about (the product plan's trigger map).
export const NOTIFICATION_TYPES = [
  "task_assigned",
  "task_status_changed",
  "comment_added",
  "mention",
  "task_blocked",
  "sprint_started",
  "invitation",
  "due_soon",
  "overdue",
] as const;

export const taskStatusSchema = z.enum(TASK_STATUSES);
export const prioritySchema = z.enum(PRIORITIES);
export const taskSizeSchema = z.enum(TASK_SIZES);
export const workspaceRoleSchema = z.enum(WORKSPACE_ROLES);
export const projectRoleSchema = z.enum(PROJECT_ROLES);
export const relationTypeSchema = z.enum(RELATION_TYPES);
export const invitationStatusSchema = z.enum(INVITATION_STATUSES);
export const sprintStatusSchema = z.enum(SPRINT_STATUSES);
export const notificationTypeSchema = z.enum(NOTIFICATION_TYPES);

export type TaskStatus = z.infer<typeof taskStatusSchema>;
export type Priority = z.infer<typeof prioritySchema>;
export type TaskSize = z.infer<typeof taskSizeSchema>;
export type WorkspaceRole = z.infer<typeof workspaceRoleSchema>;
export type ProjectRole = z.infer<typeof projectRoleSchema>;
export type RelationType = z.infer<typeof relationTypeSchema>;
export type InvitationStatus = z.infer<typeof invitationStatusSchema>;
export type SprintStatus = z.infer<typeof sprintStatusSchema>;
export type NotificationType = z.infer<typeof notificationTypeSchema>;
