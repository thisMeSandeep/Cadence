import { pgTable, uuid, text, integer, timestamp } from "drizzle-orm/pg-core";
import { tasks } from "./tasks";
import { user } from "./auth";

// A file attached to a task. The bytes live in Cloudinary; this row holds the metadata plus
// the public_id we need to delete the asset later. Cascades with the task; uploader set null
// on user delete (the attachment is kept, per D5).
export const attachments = pgTable("attachments", {
  id: uuid("id").primaryKey().defaultRandom(),
  taskId: uuid("task_id")
    .notNull()
    .references(() => tasks.id, { onDelete: "cascade" }),
  uploaderId: text("uploader_id").references(() => user.id, { onDelete: "set null" }),
  url: text("url").notNull(),
  // Storage provider's id for the asset, used to delete it. Empty when storage isn't configured.
  publicId: text("public_id").notNull(),
  filename: text("filename").notNull(),
  size: integer("size").notNull(),
  mime: text("mime").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Attachment = typeof attachments.$inferSelect;
export type NewAttachment = typeof attachments.$inferInsert;
