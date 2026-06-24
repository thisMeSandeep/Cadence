import { Hono } from "hono";
import { MAX_ATTACHMENT_BYTES } from "@cadence/types";
import {
  addAttachment,
  listAttachments,
  getAttachmentInTask,
  deleteAttachment,
} from "../db/attachments";
import { uploadAttachment, deleteAttachment as removeStoredFile } from "../lib/storage";
import { HttpError } from "../lib/http-error";
import { getUser } from "../middleware/session";
import {
  requireProjectAccess,
  requireProjectWrite,
  requireTaskInProject,
  getProjectFromContext,
} from "../middleware/authorize";
import type { AppVariables } from "../middleware/session";

// Mounted at /projects/:projectId/tasks/:taskId/attachments.
export const attachmentRoutes = new Hono<{ Variables: AppVariables }>();

attachmentRoutes.get("/", requireProjectAccess, async (c) => {
  const task = await requireTaskInProject(c);
  return c.json(await listAttachments(task.id));
});

// Upload a file (multipart/form-data, field name "file") and record it against the task.
attachmentRoutes.post("/", requireProjectWrite, async (c) => {
  const project = getProjectFromContext(c);
  const task = await requireTaskInProject(c);

  const form = await c.req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "Expected a file in the 'file' field");
  if (file.size === 0) throw new HttpError(400, "File is empty");
  if (file.size > MAX_ATTACHMENT_BYTES) throw new HttpError(413, "File is too large");

  const buffer = Buffer.from(await file.arrayBuffer());
  const stored = await uploadAttachment({
    buffer,
    filename: file.name,
    projectId: project.id,
    taskId: task.id,
  });

  const attachment = await addAttachment({
    taskId: task.id,
    uploaderId: getUser(c).id,
    url: stored.url,
    publicId: stored.publicId,
    filename: file.name,
    size: file.size,
    mime: file.type || "application/octet-stream",
  });
  return c.json(attachment, 201);
});

// Remove an attachment (uploader or project lead/admin). Deletes the stored file too.
attachmentRoutes.delete("/:attachmentId", requireProjectWrite, async (c) => {
  const task = await requireTaskInProject(c);
  const existing = await getAttachmentInTask(task.id, c.req.param("attachmentId"));
  if (!existing) throw new HttpError(404, "Attachment not found");

  const isUploader = existing.uploaderId === getUser(c).id;
  const isLead = c.get("projectRole") === "lead";
  if (!isUploader && !isLead) throw new HttpError(403, "Forbidden");

  await removeStoredFile(existing.publicId, existing.url);
  await deleteAttachment(task.id, existing.id);
  return c.body(null, 204);
});
