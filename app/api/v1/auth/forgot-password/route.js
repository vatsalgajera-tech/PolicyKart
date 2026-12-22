import crypto from "crypto";
import { nanoid } from "nanoid";
import { query } from "@/lib/db";
import { ok, fail } from "@/lib/response";
import { logEvent } from "@/lib/tracking";
import { sendPasswordResetEmail } from "@/lib/mail";
import { forgotPasswordSchema } from "@/lib/validators/auth";
import { parseWithSchema } from "@/lib/validators/parse";

function hashResetToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function getBaseUrl(request) {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  }
  const origin = request.headers.get("origin");
  if (origin) return origin.replace(/\/+$/, "");
  return new URL(request.url).origin;
}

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
    await logEvent({
      userId: user.id,
      role: user.role,
      category: "auth",
      event: "password_reset_denied",
      entityType: "users",
      entityId: user.id,
      details: { reason: `agent_status:${user.agent_status}` },
    });
    return fail("Only approved and active accounts can reset their password.", 403);
  }

  const token = nanoid(20);
  const tokenHash = hashResetToken(token);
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
    return fail("Failed to send reset email. Please check SMTP configuration and try again.", 500);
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
