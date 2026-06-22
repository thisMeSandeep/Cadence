import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"])
    .default("info"),
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(1),
  BETTER_AUTH_URL: z.url(),
  // Email is optional: without a Resend key, invites still work — the link is returned
  // in the API response and emails are logged instead of sent.
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default("Cadence <onboarding@resend.dev>"),
  // Base URL of the web app, used to build invite links.
  WEB_URL: z.url().default("http://localhost:5173"),
  // File storage is optional: without Cloudinary credentials, attachments are still recorded
  // but the file isn't uploaded — the url is a stub and a warning is logged. Set all three to
  // enable real uploads. Self-hosters can swap apps/api/src/lib/storage.ts for another provider.
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  // Base folder under which all attachments are organized in Cloudinary.
  CLOUDINARY_FOLDER: z.string().default("cadence"),
  // How often to send an SSE keep-alive ping, in ms. Below typical proxy idle timeouts (~30–60s).
  SSE_KEEPALIVE_MS: z.coerce.number().default(25_000),
});

const parsed = envSchema.safeParse(process.env);

// Fail loudly at startup
if (!parsed.success) {
  console.error(
    "Invalid environment variables:\n" + z.prettifyError(parsed.error),
  );
  process.exit(1);
}

export const env = parsed.data;
