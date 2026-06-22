import { pgTable, uuid, text, boolean, integer, date, timestamp } from "drizzle-orm/pg-core";
import { projects } from "./projects";
import { sprints } from "./sprints";
import { user } from "./auth";
import { taskStatusEnum, priorityEnum, taskSizeEnum } from "./enums";

// The unit of work. FKs follow D5: cascade with the project; sprint/assignee/reporter set null.
export const tasks = pgTable("tasks", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  sprintId: uuid("sprint_id").references(() => sprints.id, { onDelete: "set null" }),
  assigneeId: text("assignee_id").references(() => user.id, { onDelete: "set null" }),
  reporterId: text("reporter_id").references(() => user.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  description: text("description"),
  status: taskStatusEnum("status").notNull().default("backlog"),
  priority: priorityEnum("priority").notNull().default("medium"),
  size: taskSizeEnum("size"),
  dueDate: date("due_date"),
  isBlocked: boolean("is_blocked").notNull().default(false),
  blockerNote: text("blocker_note"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

// A one-level checklist breakdown of a task. Cascades when its task is deleted (D5).
export const subTasks = pgTable("sub_tasks", {
  id: uuid("id").primaryKey().defaultRandom(),
  taskId: uuid("task_id")
    .notNull()
    .references(() => tasks.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  isDone: boolean("is_done").notNull().default(false),
  position: integer("position").notNull().default(0),
});

export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
export type SubTask = typeof subTasks.$inferSelect;
export type NewSubTask = typeof subTasks.$inferInsert;
