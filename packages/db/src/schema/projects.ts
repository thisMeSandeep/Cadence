import { pgTable, uuid, text, timestamp, unique } from "drizzle-orm/pg-core";
import { workspaces } from "./workspaces";
import { user } from "./auth";
import { projectRoleEnum } from "./enums";

// A body of work inside a workspace. Cascades when its workspace is deleted (D5).
export const projects = pgTable(
  "projects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    key: text("key").notNull(),
    description: text("description"),
    // Icon slug (resolved to an Iconify icon by the web app). Null = use default.
    icon: text("icon"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [unique("projects_workspace_key_unique").on(t.workspaceId, t.key)],
);

// Explicit project membership with a role. One row per user per project.
export const projectMembers = pgTable(
  "project_members",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: projectRoleEnum("role").notNull().default("developer"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [unique("project_members_project_user_unique").on(t.projectId, t.userId)],
);

export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;
export type ProjectMember = typeof projectMembers.$inferSelect;
export type NewProjectMember = typeof projectMembers.$inferInsert;
