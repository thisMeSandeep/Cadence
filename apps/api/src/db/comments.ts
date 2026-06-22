import { and, asc, eq } from "drizzle-orm";
import { comments } from "@cadence/db";
import { db } from "./client";

export async function addComment(input: {
  taskId: string;
  authorId: string;
  body: string;
  parentId?: string | null;
}) {
  const [comment] = await db.insert(comments).values(input).returning();
  if (!comment) throw new Error("Failed to create comment");
  return comment;
}

// All of a task's comments, oldest first (the route builds the thread tree).
export function listComments(taskId: string) {
  return db
    .select()
    .from(comments)
    .where(eq(comments.taskId, taskId))
    .orderBy(asc(comments.createdAt));
}

export async function getCommentInTask(taskId: string, commentId: string) {
  const [comment] = await db
    .select()
    .from(comments)
    .where(and(eq(comments.id, commentId), eq(comments.taskId, taskId)))
    .limit(1);
  return comment;
}

export async function updateComment(taskId: string, commentId: string, body: string) {
  const [comment] = await db
    .update(comments)
    .set({ body })
    .where(and(eq(comments.id, commentId), eq(comments.taskId, taskId)))
    .returning();
  return comment;
}

export async function deleteComment(taskId: string, commentId: string) {
  const [deleted] = await db
    .delete(comments)
    .where(and(eq(comments.id, commentId), eq(comments.taskId, taskId)))
    .returning();
  return deleted;
}
