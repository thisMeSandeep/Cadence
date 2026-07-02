import { v2 as cloudinary } from "cloudinary";
import { logger } from "@cadence/logger";
import { env } from "../config/env";

// The single file-storage entry point. Env-gated like email: without Cloudinary credentials we
// skip the upload and return a stub, so local dev and self-hosting aren't blocked. Swap this
// module to change provider.
const configured = Boolean(
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET,
);

const credentials = {
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
};

function ensureConfigured() {
  cloudinary.config(credentials);
}

if (configured) {
  ensureConfigured();
  logger.info("Cloudinary configured (signed uploads enabled)");
} else if (env.CLOUDINARY_CLOUD_NAME || env.CLOUDINARY_API_KEY || env.CLOUDINARY_API_SECRET) {
  logger.warn(
    {
      cloudName: Boolean(env.CLOUDINARY_CLOUD_NAME),
      apiKey: Boolean(env.CLOUDINARY_API_KEY),
      apiSecret: Boolean(env.CLOUDINARY_API_SECRET),
    },
    "Cloudinary only partially configured — uploads will fail. Set all three keys and restart.",
  );
} else {
  logger.info("Cloudinary not configured — uploads return stub URLs");
}
function folderFor(projectId: string, taskId: string) {
  return `${env.CLOUDINARY_FOLDER}/projects/${projectId}/tasks/${taskId}`;
}

export type StoredFile = { url: string; publicId: string };

// Upload a user's avatar. Lives under <base>/avatars/<userId>; previous avatars
// for the same user are overwritten via a fixed public_id.
export async function uploadAvatar(opts: {
  buffer: Buffer;
  userId: string;
}): Promise<StoredFile> {
  const folder = `${env.CLOUDINARY_FOLDER}/avatars`;
  if (!configured) {
    logger.warn({ folder }, "avatar not uploaded (Cloudinary not configured)");
    return { url: `stub://${folder}/${opts.userId}`, publicId: "" };
  }
  ensureConfigured();
  const result = await new Promise<{
    secure_url: string;
    public_id: string;
    eager?: { secure_url: string }[];
  }>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: opts.userId,
        overwrite: true,
        resource_type: "image",
        eager: [{ width: 256, height: 256, crop: "fill", gravity: "face" }],
      },
      (error, res) => {
        if (error || !res) reject(error ?? new Error("Upload failed"));
        else resolve(res);
      },
    );
    stream.end(opts.buffer);
  });
  // Prefer the cropped derivation; fall back to the original if it's absent.
  return {
    url: result.eager?.[0]?.secure_url ?? result.secure_url,
    publicId: result.public_id,
  };
}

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

  ensureConfigured();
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
  ensureConfigured();
  await cloudinary.uploader.destroy(publicId, {
    resource_type: resourceTypeFromUrl(url),
  });
}
