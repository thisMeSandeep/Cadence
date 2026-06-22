import { pgEnum } from "drizzle-orm/pg-core";
import {
  TASK_STATUSES,
  PRIORITIES,
  TASK_SIZES,
  WORKSPACE_ROLES,
  PROJECT_ROLES,
  RELATION_TYPES,
  INVITATION_STATUSES,
  SPRINT_STATUSES,
  NOTIFICATION_TYPES,
} from "@cadence/types";

// Postgres enum types, built from the canonical values in @cadence/types so the DB and
// validation layers can never drift apart.
export const taskStatusEnum = pgEnum("task_status", TASK_STATUSES);
export const priorityEnum = pgEnum("priority", PRIORITIES);
export const taskSizeEnum = pgEnum("task_size", TASK_SIZES);
export const workspaceRoleEnum = pgEnum("workspace_role", WORKSPACE_ROLES);
export const projectRoleEnum = pgEnum("project_role", PROJECT_ROLES);
export const relationTypeEnum = pgEnum("relation_type", RELATION_TYPES);
export const invitationStatusEnum = pgEnum("invitation_status", INVITATION_STATUSES);
export const sprintStatusEnum = pgEnum("sprint_status", SPRINT_STATUSES);
export const notificationTypeEnum = pgEnum("notification_type", NOTIFICATION_TYPES);
