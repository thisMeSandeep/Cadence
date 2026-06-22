import { pgTable, uuid, text, jsonb, timestamp } from "drizzle-orm/pg-core";
import { tasks } from "./tasks";
import { user } from "./auth";

// A record of what changed on a task. Cascades with the task; actor set null on user delete (D5).
export const activity = pgTable("activity", {
  id: uuid("id").primaryKey().defaultRandom(),
  taskId: uuid("task_id")
    .notNull()
    .references(() => tasks.id, { onDelete: "cascade" }),
  actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
  type: text("type").notNull(),
  data: jsonb("data"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Activity = typeof activity.$inferSelect;
export type NewActivity = typeof activity.$inferInsert;
