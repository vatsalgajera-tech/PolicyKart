import nodemailer from "nodemailer";

function getTransporter() {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === "true" || port === 465;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    throw new Error("SMTP_USER and SMTP_PASS must be configured in .env.local");
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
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
    subject: "Reset your PolicyKart password",
    text: [
      `Hello ${displayName},`,
      "",
      "We received a request to reset your PolicyKart account password.",
      `Open this link to set a new password (valid for 30 minutes): ${resetUrl}`,
      "",
      "If you did not request this, you can safely ignore this email.",
    ].join("\n"),
    html: `
      <div style="font-family: Inter, system-ui, -apple-system, sans-serif; background:#f4f7f9; padding:32px 16px; color:#0f172a;">
        <div style="max-width:520px; margin:0 auto; background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; overflow:hidden; box-shadow:0 4px 16px rgba(15,23,42,0.06);">
          <div style="background:linear-gradient(135deg,#0f172a,#0f766e); padding:20px 24px; color:#ffffff;">
            <div style="font-size:18px; font-weight:800; letter-spacing:-0.02em;">PolicyKart</div>
            <div style="font-size:12px; color:#ccfbf1; margin-top:2px;">Password Reset Request</div>
          </div>
          <div style="padding:24px; font-size:14px; line-height:1.6; color:#334155;">
            <p style="margin:0 0 12px;">Hello <strong>${safeName}</strong>,</p>
            <p style="margin:0 0 18px;">We received a request to reset the password for your PolicyKart account (<strong>${safeEmail}</strong>). Click the button below to choose a new password:</p>
            <div style="text-align:center; margin:24px 0;">
              <a href="${resetUrl}" style="display:inline-block; background:linear-gradient(135deg,#0f766e,#0d9488); color:#ffffff; text-decoration:none; font-weight:600; font-size:14px; padding:12px 24px; border-radius:9px;">
                Reset Password
              </a>
            </div>
            <p style="margin:0 0 8px; font-size:12px; color:#64748b;">This link will expire in <strong>30 minutes</strong> and can only be used once.</p>
            <p style="margin:0; font-size:12px; color:#64748b; word-break:break-all;">If the button does not work, copy and paste this link:<br/><a href="${resetUrl}" style="color:#0f766e;">${resetUrl}</a></p>
          </div>
        </div>
      </div>
    `,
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
    subject: `Your Recommended Insurance Policies — PolicyKart`,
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
    html: `
      <div style="font-family: Inter, system-ui, -apple-system, sans-serif; background:#f4f7f9; padding:32px 16px; color:#0f172a;">
        <div style="max-width:540px; margin:0 auto; background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; overflow:hidden; box-shadow:0 4px 16px rgba(15,23,42,0.06);">
          <div style="background:linear-gradient(135deg,#0f172a,#0f766e); padding:20px 24px; color:#ffffff;">
            <div style="font-size:18px; font-weight:800; letter-spacing:-0.02em;">PolicyKart</div>
            <div style="font-size:12px; color:#ccfbf1; margin-top:2px;">Personalized Policy Recommendations</div>
          </div>
          <div style="padding:24px; font-size:14px; line-height:1.6; color:#334155;">
            <p style="margin:0 0 12px;">Hello <strong>${safeCustomer}</strong>,</p>
            <p style="margin:0 0 14px;"><strong>${safeAgent}</strong> has shared <strong>${countLabel}</strong> with you on PolicyKart.</p>
            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-left:3px solid #0f766e; border-radius:8px; padding:12px 14px; margin:0 0 18px; font-size:13px; color:#475569;">
              ${safeMessage}
            </div>
            <div style="text-align:center; margin:24px 0;">
              <a href="${linkUrl}" style="display:inline-block; background:linear-gradient(135deg,#0f766e,#0d9488); color:#ffffff; text-decoration:none; font-weight:600; font-size:14px; padding:12px 24px; border-radius:9px;">
                View &amp; Compare Policies →
              </a>
            </div>
            ${
              expiryText
                ? `<p style="margin:0 0 8px; font-size:12px; color:#64748b;">This personalized link is valid until <strong>${escapeHtml(expiryText)}</strong>.</p>`
                : ""
            }
            <p style="margin:0; font-size:12px; color:#64748b; word-break:break-all;">If the button does not work, copy and paste this link:<br/><a href="${linkUrl}" style="color:#0f766e;">${linkUrl}</a></p>
          </div>
        </div>
      </div>
    `,
  });
}
