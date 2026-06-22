import { pgTable, uuid, text, integer, date, timestamp } from "drizzle-orm/pg-core";
import { projects } from "./projects";
import { sprintStatusEnum } from "./enums";

// A time-boxed cycle of work within a project. Cascades when its project is deleted (D5).
export const sprints = pgTable("sprints", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  goal: text("goal"),
  startDate: date("start_date"),
  endDate: date("end_date"),
  capacity: integer("capacity"),
  retroNotes: text("retro_notes"),
  status: sprintStatusEnum("status").notNull().default("planned"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Sprint = typeof sprints.$inferSelect;
export type NewSprint = typeof sprints.$inferInsert;
