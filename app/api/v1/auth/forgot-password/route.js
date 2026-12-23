import { nanoid } from "nanoid";
import { query } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { ok, fail } from "@/lib/response";
import { logEvent } from "@/lib/tracking";
import { sendPasswordResetEmail, getBaseUrl } from "@/lib/mail";
import { forgotPasswordSchema } from "@/lib/validators/auth";
import { parseWithSchema } from "@/lib/validators/parse";

// Link get Localhost currently but then our domain policykart.in will come from .env file 

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return fail("Invalid request.", 400);
  }

  const parsed = parseWithSchema(forgotPasswordSchema, body);
  if (!parsed.success) {
    return fail(parsed.message, 400);
  }

  const { email } = parsed.data;

  const { rows } = await query(
    `SELECT id, role, name, email, agent_status
       FROM users
      WHERE lower(email) = lower($1) AND deleted_at IS NULL
      LIMIT 1`,
    [email]
  );

  const user = rows[0];
  if (!user) {
    return fail("No active account found with this email address.", 404);
  }

  if (user.role === "agent" && user.agent_status !== "approved") {
    const statusMsg = {
      pending: "Your agent account is still awaiting admin verification.",
      rejected: "Your agent registration was rejected and cannot reset its password.",
      suspended: "Your agent account is suspended and cannot reset its password.",
    }[user.agent_status] || "Only approved and active accounts can reset their password.";

    await logEvent({
      userId: user.id,
      role: user.role,
      category: "auth",
      event: "password_reset_denied",
      entityType: "users",
      entityId: user.id,
      details: { reason: `agent_status:${user.agent_status}` },
    });
    return fail(statusMsg, 403);
  }

  if (user.email.toLowerCase().endsWith("@customer.policykart.com")) {
    return fail(
      "This customer account uses a placeholder email. Ask your agent to update your email address, or set your password via your policy link.",
      400
    );
  }

  const secret = nanoid(20);
  const tokenHash = await hashPassword(secret);
  const token = `${user.id}.${secret}`;
  const resetUrl = `${getBaseUrl(request)}/reset-password/${token}`;

  await query(
    `UPDATE users
        SET reset_token_hash = $1,
            reset_expires_at = NOW() + INTERVAL '30 minutes',
            updated_at = NOW()
      WHERE id = $2`,
    [tokenHash, user.id]
  );

  try {
    // Goes to mail.js file template mail send
    await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl,
    });
  } catch (err) {
    await query(
      `UPDATE users
          SET reset_token_hash = NULL,
              reset_expires_at = NULL
        WHERE id = $1`,
      [user.id]
    );
    console.error("Password reset email failed:", err.message);
    return fail("Failed to send reset email. Try again later.", 500);
  }

  await logEvent({
    userId: user.id,
    role: user.role,
    category: "auth",
    event: "password_reset_requested",
    entityType: "users",
    entityId: user.id,
  });

  return ok({
    message: "A password reset link has been sent to your registered email address.",
  });
}
