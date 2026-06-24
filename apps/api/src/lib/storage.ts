import { v2 as cloudinary } from "cloudinary";
import { logger } from "@cadence/logger";
import { env } from "../config/env";

// The single file-storage entry point. Env-gated like email: without Cloudinary credentials we
// skip the upload and return a stub, so local dev and self-hosting aren't blocked. Swap this
// module to change provider.
const configured = Boolean(
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET,
);

if (configured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  });
}

// All attachments live under a dedicated, predictable tree:
//   <base>/projects/<projectId>/tasks/<taskId>
// so a task's files are grouped together and easy to find or purge in the Cloudinary console.
function folderFor(projectId: string, taskId: string) {
  return `${env.CLOUDINARY_FOLDER}/projects/${projectId}/tasks/${taskId}`;
}

export type StoredFile = { url: string; publicId: string };

export async function uploadAttachment(opts: {
  buffer: Buffer;
  filename: string;
  projectId: string;
  taskId: string;
}): Promise<StoredFile> {
  const folder = folderFor(opts.projectId, opts.taskId);

  if (!configured) {
    logger.warn(
      { filename: opts.filename, folder },
      "file not uploaded (Cloudinary not configured)",
    );
    return { url: `stub://${folder}/${opts.filename}`, publicId: "" };
  }

  // resource_type "auto" lets Cloudinary handle images, video, and raw files alike.
  const result = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "auto", use_filename: true, unique_filename: true },
      (error, res) => {
        if (error || !res) reject(error ?? new Error("Upload failed"));
        else resolve(res);
      },
    );
    stream.end(opts.buffer);
  });

  return { url: result.secure_url, publicId: result.public_id };
}

// Cloudinary's destroy needs the concrete resource type ("auto" is upload-only).
// We didn't persist it, but the secure_url embeds it: /<type>/upload/...
function resourceTypeFromUrl(url: string): "image" | "video" | "raw" {
  const match = /\/(image|video|raw)\/upload\//.exec(url);
  return (match?.[1] as "image" | "video" | "raw") ?? "image";
}

export async function deleteAttachment(publicId: string, url: string) {
  if (!configured || !publicId) return;
  await cloudinary.uploader.destroy(publicId, { resource_type: resourceTypeFromUrl(url) });
}
