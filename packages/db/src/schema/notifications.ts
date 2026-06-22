import { pgTable, uuid, text, jsonb, timestamp } from "drizzle-orm/pg-core";
import type { NotificationData } from "@cadence/types";
import { user } from "./auth";
import { notificationTypeEnum } from "./enums";

// An in-app notification for one user. The recipient set per event lives in the policy module
// (apps/api/src/notifications/policy.ts), not here. Cascades when the user is deleted.
export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  type: notificationTypeEnum("type").notNull(),
  data: jsonb("data").$type<NotificationData>().notNull().default({}),
  // Null until the user reads it.
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;
export type NewNotification = typeof notifications.$inferInsert;
