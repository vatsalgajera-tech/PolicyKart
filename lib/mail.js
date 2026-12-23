import nodemailer from "nodemailer";

let cachedTransporter = null;

function getTransporter() {
  if (cachedTransporter) return cachedTransporter;

  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === "true" || port === 465;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    throw new Error("SMTP_USER and SMTP_PASS must be configured in .env.local");
  }

  cachedTransporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });

  return cachedTransporter;
}

// app/api/v1/agent/links/send-email/route.js =  ${getBaseUrl(request)}/link/${link.token}
// app/api/v1/auth/forgot-password/route.js = ${getBaseUrl(request)}/reset-password/${token}

export function getBaseUrl(request) {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  }
  const origin = request.headers.get("origin");
  if (origin) return origin.replace(/\/+$/, "");
  return new URL(request.url).origin;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderEmailLayout({ subtitle, bodyHtml, ctaLabel, ctaUrl, footerHtml = "" }) {
  const safeUrl = escapeHtml(ctaUrl);
  return `
    <div style="font-family: Inter, system-ui, -apple-system, sans-serif; background:#f4f7f9; padding:32px 16px; color:#0f172a;">
      <div style="max-width:540px; margin:0 auto; background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; overflow:hidden; box-shadow:0 4px 16px rgba(15,23,42,0.06);">
        <div style="background:linear-gradient(135deg,#0f172a,#0f766e); padding:20px 24px; color:#ffffff;">
          <div style="font-size:18px; font-weight:800; letter-spacing:-0.02em;">PolicyKart</div>
          <div style="font-size:12px; color:#ccfbf1; margin-top:2px;">${escapeHtml(subtitle)}</div>
        </div>
        <div style="padding:24px; font-size:14px; line-height:1.6; color:#334155;">
          ${bodyHtml}
          <div style="text-align:center; margin:24px 0;">
            <a href="${safeUrl}" style="display:inline-block; background:linear-gradient(135deg,#0f766e,#0d9488); color:#ffffff; text-decoration:none; font-weight:600; font-size:14px; padding:12px 24px; border-radius:9px;">
              ${ctaLabel}
            </a>
          </div>
          ${footerHtml}
         </div>
      </div>
    </div>
  `;
}

export async function sendPasswordResetEmail({ to, name, resetUrl }) {
  const transporter = getTransporter();
  const from = process.env.SMTP_FROM || `"PolicyKart" <${process.env.SMTP_USER}>`;
  const displayName = name || "User";
  const safeName = escapeHtml(displayName);
  const safeEmail = escapeHtml(to);

  await transporter.sendMail({
    from,
    to,
    subject: "Reset Password | PolicyKart - Insure with 'Trust'!",
    text: [
      `Hello ${displayName},`,
      "",
      "We received a request to reset your PolicyKart account password.",
      `Open this link to set a new password (valid for 10 minutes): ${resetUrl}`,
      "",
      "If you did not request this, you can safely ignore this email.",
    ].join("\n"),
    html: renderEmailLayout({
      subtitle: "Password Reset Request",
      bodyHtml: `
        <p style="margin:0 0 12px;">Hello <strong>${safeName}</strong>,</p>
        <p style="margin:0 0 18px;">We received a request to reset the password for your PolicyKart account (<strong>${safeEmail}</strong>). Click the button below to choose a new password:</p>
      `,
      ctaLabel: "Reset Password",
      ctaUrl: resetUrl,
      footerHtml: `<p style="margin:0 0 8px; font-size:12px; color:#64748b;">This link will expire in <strong>10 minutes</strong> and can only be used once.</p>`,
    }),
  });
}

export async function sendPolicyLinkEmail({
  to,
  customerName,
  agentName,
  message,
  linkUrl,
  policyCount,
  expiresAt,
}) {
  const transporter = getTransporter();
  const from = process.env.SMTP_FROM || `"PolicyKart" <${process.env.SMTP_USER}>`;
  const safeCustomer = escapeHtml(customerName || "Customer");
  const safeAgent = escapeHtml(agentName || "Your PolicyKart Advisor");
  const safeMessage = escapeHtml(
    message || "I have curated eligible insurance policies tailored to your requirements."
  );
  const countLabel = policyCount
    ? `${policyCount} eligible ${policyCount === 1 ? "policy" : "policies"}`
    : "your personalized policy recommendations";
  const expiryText = expiresAt
    ? new Date(expiresAt).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
    : null;

  await transporter.sendMail({
    from,
    to,
    subject: "Personalized Policies Recommandation | PolicyKart - Insure with 'Trust'!",
    text: [
      `Hello ${customerName || "Customer"},`,
      "",
      `${agentName || "Your PolicyKart Advisor"} has shared ${countLabel} with you on PolicyKart.`,
      message ? `\nMessage from advisor:\n${message}` : "",
      "",
      `View & Compare Policies: ${linkUrl}`,
      expiryText ? `Link valid until: ${expiryText}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
    html: renderEmailLayout({
      subtitle: "Personalized Policy Recommendations",
      bodyHtml: `
        <p style="margin:0 0 12px;">Hello <strong>${safeCustomer}</strong>,</p>
        <p style="margin:0 0 14px;"><strong>${safeAgent}</strong> has shared <strong>${countLabel}</strong> with you on PolicyKart.</p>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-left:3px solid #0f766e; border-radius:8px; padding:12px 14px; margin:0 0 18px; font-size:13px; color:#475569;">
          ${safeMessage}
        </div>
      `,
      ctaLabel: "Explore&amp; Policies →",
      ctaUrl: linkUrl,
      footerHtml: expiryText
        ? `<p style="margin:0 0 8px; font-size:12px; color:#64748b;">This personalized link is valid until <strong>${escapeHtml(expiryText)}</strong>.</p>`
        : "",
    }),
  });
}
