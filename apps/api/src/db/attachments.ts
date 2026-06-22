import { and, asc, eq } from "drizzle-orm";
import { attachments } from "@cadence/db";
import { db } from "./client";

export async function addAttachment(input: {
  taskId: string;
  uploaderId: string;
  url: string;
  publicId: string;
  filename: string;
  size: number;
  mime: string;
}) {
  const [attachment] = await db.insert(attachments).values(input).returning();
  if (!attachment) throw new Error("Failed to create attachment");
  return attachment;
}

// A task's attachments, oldest first.
export function listAttachments(taskId: string) {
  return db
    .select()
    .from(attachments)
    .where(eq(attachments.taskId, taskId))
    .orderBy(asc(attachments.createdAt));
}

export async function getAttachmentInTask(taskId: string, attachmentId: string) {
  const [attachment] = await db
    .select()
    .from(attachments)
    .where(and(eq(attachments.id, attachmentId), eq(attachments.taskId, taskId)))
    .limit(1);
  return attachment;
}

export async function deleteAttachment(taskId: string, attachmentId: string) {
  const [deleted] = await db
    .delete(attachments)
    .where(and(eq(attachments.id, attachmentId), eq(attachments.taskId, taskId)))
    .returning();
  return deleted;
}
