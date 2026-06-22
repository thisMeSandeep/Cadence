import { Hono } from "hono";
import { createCommentSchema, updateCommentSchema } from "@cadence/types";
import type { Comment } from "@cadence/db";
import {
  addComment,
  listComments,
  getCommentInTask,
  updateComment,
  deleteComment,
} from "../db/comments";
import { listProjectMemberIds } from "../db/projects";
import { notify } from "../notifications/create";
import { parseMentions } from "../lib/mentions";
import { validate } from "../lib/validate";
import { HttpError } from "../lib/http-error";
import { getUser } from "../middleware/session";
import {
  requireProjectAccess,
  requireProjectWrite,
  requireTaskInProject,
  getProjectFromContext,
} from "../middleware/authorize";
import type { AppVariables } from "../middleware/session";

// Mounted at /projects/:projectId/tasks/:taskId/comments.
export const commentRoutes = new Hono<{ Variables: AppVariables }>();

// Attach the mentioned member ids (only @mentions that resolve to real project members).
function withMentions(comment: Comment, memberIds: Set<string>) {
  const mentionedUserIds = parseMentions(comment.body).filter((id) => memberIds.has(id));
  return { ...comment, mentionedUserIds };
}

type ThreadNode = ReturnType<typeof withMentions> & { replies: ThreadNode[] };

// Build a reply tree from the flat, time-ordered list.
function buildThread(rows: Comment[], memberIds: Set<string>): ThreadNode[] {
  const nodes = new Map<string, ThreadNode>();
  for (const row of rows) nodes.set(row.id, { ...withMentions(row, memberIds), replies: [] });

  const roots: ThreadNode[] = [];
  for (const row of rows) {
    const node = nodes.get(row.id)!;
    const parent = row.parentId ? nodes.get(row.parentId) : undefined;
    if (parent) parent.replies.push(node);
    else roots.push(node);
  }
  return roots;
}

commentRoutes.get("/", requireProjectAccess, async (c) => {
  const project = getProjectFromContext(c);
  const task = await requireTaskInProject(c);
  const [rows, memberIds] = await Promise.all([
    listComments(task.id),
    listProjectMemberIds(project.id),
  ]);
  return c.json(buildThread(rows, new Set(memberIds)));
});

commentRoutes.post(
  "/",
  requireProjectWrite,
  validate("json", createCommentSchema),
  async (c) => {
    const project = getProjectFromContext(c);
    const task = await requireTaskInProject(c);
    const { body, parentId } = c.req.valid("json");

    if (parentId && !(await getCommentInTask(task.id, parentId))) {
      throw new HttpError(400, "Parent comment is not on this task");
    }

    const actorId = getUser(c).id;
    const comment = await addComment({ taskId: task.id, authorId: actorId, body, parentId });
    const memberIds = new Set(await listProjectMemberIds(project.id));

    await notify({
      type: "comment_added",
      actorId,
      projectId: project.id,
      taskId: task.id,
      commentId: comment.id,
      assigneeId: task.assigneeId,
      reporterId: task.reporterId,
    });
    const mentioned = parseMentions(comment.body).filter((id) => memberIds.has(id));
    if (mentioned.length > 0) {
      await notify({
        type: "mention",
        actorId,
        projectId: project.id,
        taskId: task.id,
        commentId: comment.id,
        mentionedUserIds: mentioned,
      });
    }
    return c.json(withMentions(comment, memberIds), 201);
  },
);

// Edit a comment (author only).
commentRoutes.patch(
  "/:commentId",
  requireProjectWrite,
  validate("json", updateCommentSchema),
  async (c) => {
    const project = getProjectFromContext(c);
    const task = await requireTaskInProject(c);
    const existing = await getCommentInTask(task.id, c.req.param("commentId"));
    if (!existing) throw new HttpError(404, "Comment not found");
    if (existing.authorId !== getUser(c).id) throw new HttpError(403, "Not your comment");

    const comment = await updateComment(task.id, existing.id, c.req.valid("json").body);
    if (!comment) throw new HttpError(404, "Comment not found");
    const memberIds = new Set(await listProjectMemberIds(project.id));
    return c.json(withMentions(comment, memberIds));
  },
);

// Delete a comment (author or project lead/admin).
commentRoutes.delete("/:commentId", requireProjectWrite, async (c) => {
  const task = await requireTaskInProject(c);
  const existing = await getCommentInTask(task.id, c.req.param("commentId"));
  if (!existing) throw new HttpError(404, "Comment not found");

  const isAuthor = existing.authorId === getUser(c).id;
  const isLead = c.get("projectRole") === "lead";
  if (!isAuthor && !isLead) throw new HttpError(403, "Forbidden");

  await deleteComment(task.id, existing.id);
  return c.body(null, 204);
});
