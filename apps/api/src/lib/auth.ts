import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "../db/client";

// Better Auth reads BETTER_AUTH_SECRET and BETTER_AUTH_URL from the environment.
// The Hono route handler and session middleware are wired up in Step 8.
export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg" }),
  emailAndPassword: { enabled: true },
});
