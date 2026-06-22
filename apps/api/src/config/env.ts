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
