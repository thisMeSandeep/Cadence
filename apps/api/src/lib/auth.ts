import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { user, session, account, verification } from "@cadence/db";
import { env } from "../config/env";
import { db } from "../db/client";

// Better Auth reads BETTER_AUTH_SECRET and BETTER_AUTH_URL from the environment.
export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user, session, account, verification },
  }),
  emailAndPassword: { enabled: true },
  // The web app runs on a different origin; Better Auth validates the request Origin against this.
  trustedOrigins: [env.WEB_URL],
});
