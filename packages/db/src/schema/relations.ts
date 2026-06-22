import { pgTable, uuid, unique } from "drizzle-orm/pg-core";
import { tasks } from "./tasks";
import { relationTypeEnum } from "./enums";

// A single directed link between two tasks (D2). The inverse (e.g. blocked_by) is derived
// at read time, never stored. Unique on (source, target, type); cascades on task delete.
export const taskRelations = pgTable(
  "task_relations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sourceTaskId: uuid("source_task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    targetTaskId: uuid("target_task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    type: relationTypeEnum("type").notNull(),
  },
  (t) => [
    unique("task_relations_source_target_type_unique").on(
      t.sourceTaskId,
      t.targetTaskId,
      t.type,
    ),
  ],
);

export type TaskRelation = typeof taskRelations.$inferSelect;
export type NewTaskRelation = typeof taskRelations.$inferInsert;
