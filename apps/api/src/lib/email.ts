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

// --- Templates ---------------------------------------------------------------
// Email clients only reliably render table layouts + inline styles (no <style>,
// no fl/grid, no external CSS). Everything below stays within that boundary.

// Brand purple as hex — the app's --primary oklch(0.5461 0.2152 282.7) has no
// email-safe equivalent, so this is its sRGB approximation.
const BRAND = "#6d4aec";
const INK = "#18181b";
const MUTED = "#71717a";
const BORDER = "#e4e4e7";
const CANVAS = "#f4f4f5";

// User-supplied values (workspace names, etc.) get interpolated into markup, so
// escape them to keep the email from being an HTML-injection vector.
function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// A padded anchor styled as the brand button. Kept simple (no Outlook VML) —
// legible and clickable everywhere even if the rounded corners degrade.
function button(label: string, url: string) {
  return `<a href="${url}" style="display:inline-block;background:${BRAND};color:#ffffff;font-weight:600;font-size:15px;line-height:1;text-decoration:none;padding:14px 28px;border-radius:8px;">${escapeHtml(label)}</a>`;
}

// The shared shell: canvas, centered white card, wordmark header, footer. Body
// is trusted HTML assembled by callers below (never raw user input).
function layout(opts: { title: string; body: string }) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="light" />
    <title>${escapeHtml(opts.title)}</title>
  </head>
  <body style="margin:0;padding:0;background:${CANVAS};">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CANVAS};">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
            <tr>
              <td style="padding:0 0 24px 4px;">
                <span style="font-size:20px;font-weight:700;letter-spacing:-0.01em;color:${INK};">Cadence</span>
              </td>
            </tr>
            <tr>
              <td style="background:#ffffff;border:1px solid ${BORDER};border-radius:12px;padding:32px;">
                ${opts.body}
              </td>
            </tr>
            <tr>
              <td style="padding:20px 4px 0;color:${MUTED};font-size:12px;line-height:18px;">
                Cadence — lightweight project management for small teams.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

// The block shared by both emails: heading, lead paragraph, CTA button, and a
// copy-the-link fallback for clients that strip the button.
function content(opts: { heading: string; lead: string; buttonLabel: string; url: string }) {
  return `<h1 style="margin:0 0 12px;font-size:20px;line-height:28px;font-weight:600;color:${INK};">${escapeHtml(opts.heading)}</h1>
<p style="margin:0 0 24px;font-size:15px;line-height:24px;color:${MUTED};">${opts.lead}</p>
<div style="margin:0 0 24px;">${button(opts.buttonLabel, opts.url)}</div>
<p style="margin:0;font-size:13px;line-height:20px;color:${MUTED};">Or paste this link into your browser:<br />
<a href="${opts.url}" style="color:${BRAND};word-break:break-all;">${escapeHtml(opts.url)}</a></p>`;
}

export async function sendVerificationEmail(opts: { to: string; url: string }) {
  await sendEmail({
    to: opts.to,
    subject: "Verify your email for Cadence",
    html: layout({
      title: "Verify your email",
      body: content({
        heading: "Verify your email",
        lead: "Confirm your email address to finish setting up your Cadence account.",
        buttonLabel: "Verify email",
        url: opts.url,
      }),
    }),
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
    html: layout({
      title: "You've been invited",
      body: content({
        heading: `Join ${opts.workspaceName} on Cadence`,
        lead: `You've been invited to collaborate in <strong style="color:${INK};">${escapeHtml(
          opts.workspaceName,
        )}</strong>. Accept the invitation to get started.`,
        buttonLabel: "Accept invitation",
        url: link,
      }),
    }),
  });
}
