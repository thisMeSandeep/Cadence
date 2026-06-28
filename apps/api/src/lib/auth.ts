import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { user, session, account, verification } from "@cadence/db";
import { env } from "../config/env";
import { db } from "../db/client";
import { sendVerificationEmail } from "./email";

// We only enforce email verification when we can actually deliver mail. Without a
// Resend key (local dev / minimal self-host) the link is just logged, so requiring it
// would lock people out — fall back to the relaxed posture instead. Social-account
// linking tracks the same flag: trust a local match only once we know we verify emails.
const emailVerificationEnabled = Boolean(env.RESEND_API_KEY);

// Only register a provider when both of its credentials are present; otherwise the
// app runs on email/password alone. Callback URLs default to
// `${BETTER_AUTH_URL}/api/auth/callback/{provider}`.
const socialProviders = {
  ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
    ? {
        google: {
          clientId: env.GOOGLE_CLIENT_ID,
          clientSecret: env.GOOGLE_CLIENT_SECRET,
        },
      }
    : {}),
  ...(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET
    ? {
        github: {
          clientId: env.GITHUB_CLIENT_ID,
          clientSecret: env.GITHUB_CLIENT_SECRET,
        },
      }
    : {}),
};

// Better Auth reads BETTER_AUTH_SECRET and BETTER_AUTH_URL from the environment.
export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user, session, account, verification },
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: emailVerificationEnabled,
  },
  emailVerification: {
    sendOnSignUp: true,
    // After clicking the link, sign the user straight in instead of bouncing to login.
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendVerificationEmail({ to: user.email, url });
    },
  },
  socialProviders,
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["google", "github"],
      // When we verify emails, keep Better Auth's secure default (a local account must be
      // verified before a provider can link to it). When we don't (no Resend), relax it so
      // linking still works — trusting the provider's own verified email.
      requireLocalEmailVerified: emailVerificationEnabled,
    },
  },
  // The web app runs on a different origin; Better Auth validates the request Origin against this.
  trustedOrigins: [env.WEB_URL],
});
