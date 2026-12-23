import { query } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { ok, fail } from "@/lib/response";
import { logEvent } from "@/lib/tracking";
import { resetPasswordSchema } from "@/lib/validators/auth";
import { parseWithSchema } from "@/lib/validators/parse";

function parseCompositeToken(rawToken) {
  const parts = String(rawToken || "").trim().split(".");
  if (parts.length !== 2) return null;
  const [idPart, secret] = parts;
  if (!/^\d+$/.test(idPart) || secret.length !== 20) return null;
  const userId = Number(idPart);
  if (!Number.isSafeInteger(userId) || userId <= 0) return null;
  return { userId, secret };
}

async function findAuthorizedUserByToken(rawToken) {
  const parsedToken = parseCompositeToken(rawToken);
  if (!parsedToken) {
    return { error: fail("This reset link is invalid or has expired.", 400) };
  }

  const { rows } = await query(
    `SELECT id, role, name, email, agent_status, reset_token_hash
       FROM users
      WHERE id = $1
        AND reset_token_hash IS NOT NULL
        AND reset_expires_at > NOW()
        AND deleted_at IS NULL
      LIMIT 1`,
    [parsedToken.userId]
  );

  const user = rows[0];
  if (!user || !(await verifyPassword(parsedToken.secret, user.reset_token_hash))) {
    return { error: fail("This reset link is invalid or has expired.", 400) };
  }

  if (user.role === "agent" && user.agent_status !== "approved") {
    return { error: fail("You are not authorized to reset this account's password.", 403) };
  }

  return { user, tokenHash: user.reset_token_hash };
}

export async function GET(request) {
  const token = String(request.nextUrl.searchParams.get("token") || "").trim();
  const { user, error } = await findAuthorizedUserByToken(token);
  if (error) return error;

  return ok({
    email: user.email,
    name: user.name,
    role: user.role,
  });
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return fail("Invalid request.", 400);
  }

  // Input Validators ZOD
  const parsed = parseWithSchema(resetPasswordSchema, body);

  if (!parsed.success) {
    return fail(parsed.message, 400);
  }

  const { token, password } = parsed.data;
  const { user, tokenHash, error } = await findAuthorizedUserByToken(token);
  if (error) return error;

  const passwordHash = await hashPassword(password);
  const updateRes = await query(
    `UPDATE users
        SET password_hash = $1,
            reset_token_hash = NULL,
            reset_expires_at = NULL,
            updated_at = NOW(),
            updated_by = $2
      WHERE id = $2
        AND reset_token_hash = $3
        AND reset_expires_at > NOW()
        AND deleted_at IS NULL
      RETURNING id`,
    [passwordHash, user.id, tokenHash]
  );

  if (updateRes.rowCount === 0) {
    return fail("This reset link is invalid or has already been used.", 400);
  }

  await logEvent({
    userId: user.id,
    role: user.role,
    category: "auth",
    event: "password_reset",
    entityType: "users",
    entityId: user.id,
  });

  return ok({
    message: "Your password has been reset successfully. You can now sign in.",
  });
}
