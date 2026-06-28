import { Resend } from "resend";
import { logger } from "@cadence/logger";
import { env } from "../config/env";

// The single email entry point. Env-gated: no RESEND_API_KEY means we log instead of send,
// so local dev and self-hosting aren't blocked on email. Swap this module to change provider.
const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

export async function sendEmail(opts: { to: string; subject: string; html: string }) {
  if (!resend) {
    logger.warn({ to: opts.to, subject: opts.subject }, "email not sent (no RESEND_API_KEY)");
    return;
  }
  // Resend returns errors in the response (it doesn't throw), so surface them —
  // otherwise a bad from-address or domain fails silently.
  const { data, error } = await resend.emails.send({
    from: env.EMAIL_FROM,
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
  });
  if (error) {
    logger.error({ to: opts.to, from: env.EMAIL_FROM, error }, "email send failed");
    return;
  }
  logger.info({ to: opts.to, id: data?.id }, "email sent");
}

export async function sendVerificationEmail(opts: { to: string; url: string }) {
  await sendEmail({
    to: opts.to,
    subject: "Verify your email for Cadence",
    html: `<p>Confirm your email address to finish setting up your Cadence account.</p>
<p><a href="${opts.url}">Verify email</a></p>`,
  });
}

export async function sendInvitationEmail(opts: {
  to: string;
  workspaceName: string;
  token: string;
}) {
  const link = `${env.WEB_URL}/invite/${opts.token}`;
  await sendEmail({
    to: opts.to,
    subject: `You've been invited to ${opts.workspaceName} on Cadence`,
    html: `<p>You've been invited to join <strong>${opts.workspaceName}</strong> on Cadence.</p>
<p><a href="${link}">Accept the invitation</a></p>`,
  });
}
