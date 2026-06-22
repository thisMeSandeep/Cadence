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
  await resend.emails.send({
    from: env.EMAIL_FROM,
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
  });
}

export async function sendInvitationEmail(opts: {
  to: string;
  workspaceName: string;
  token: string;
}) {
  const link = `${env.WEB_URL}/invite/accept?token=${opts.token}`;
  await sendEmail({
    to: opts.to,
    subject: `You've been invited to ${opts.workspaceName} on Cadence`,
    html: `<p>You've been invited to join <strong>${opts.workspaceName}</strong> on Cadence.</p>
<p><a href="${link}">Accept the invitation</a></p>`,
  });
}
