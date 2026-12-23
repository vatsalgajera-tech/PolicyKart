import { query } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { signToken, setAuthCookie, dashboardPath } from "@/lib/auth";
import { logEvent } from "@/lib/tracking";
import { ok, fail } from "@/lib/response";
import { loginSchema } from "@/lib/validators/auth";
import { parseWithSchema } from "@/lib/validators/parse";

export async function POST(request) {
    let body;
    try {
        body = await request.json();
    } catch {
        return fail("Invalid request", 400);
    }

    const parsed = parseWithSchema(loginSchema, {
        role: String(body.role || "").toLowerCase(),
        identifier: body.identifier,
        password: body.password,
    });
    if (!parsed.success) {
        return fail("Role, ID/email and password are required", 400);
    }
    const { role, identifier, password } = parsed.data;

    const normalizedMobile = identifier.replace(/\s+/g, "").replace(/^\+91/, "");

    const { rows } = await query(
        `SELECT id, user_code, role, name, password_hash, agent_status, status_reason
       FROM users
      WHERE role = $1 AND deleted_at IS NULL
        AND (lower(email) = lower($2) OR mobile = $2 OR mobile = $3 OR upper(user_code) = upper($2))
      LIMIT 1`,
        [role, identifier, normalizedMobile]
    );
    const user = rows[0];

    if (user && !user.password_hash) {
        await logEvent({
            userId: user.id,
            role: user.role,
            category: "auth",
            event: "login_failed",
            entityType: "users",
            entityId: user.id,
            details: { identifier: identifier.toLowerCase(), role, reason: "password_not_set" },
        });
        return fail(
            "Password is not set for this account yet. Use Reset Password or your policy link to set one.",
            401
        );
    }

    const valid = user && (await verifyPassword(password, user.password_hash));
    if (!valid) {
        // Add data in tracking_history table 
        await logEvent({
            userId: user?.id ?? null,
            role: user?.role ?? "system",
            category: "auth",
            event: "login_failed",
            entityType: "users",
            entityId: user?.id ?? null,
            details: { identifier: identifier.toLowerCase(), role },
        });
        return fail("Invalid credentials", 401);
    }

    if (user.role === "agent" && user.agent_status !== "approved") {
        const msg = {
            pending: "Your account is awaiting admin verification.",
            rejected: `Your registration was rejected permanently. Please apply again. ${user.status_reason || ""}`.trim(),
            suspended: `Your account is suspended due to suspicious activity in your account. ${user.status_reason || ""}`.trim(),
        }[user.agent_status] || "Your account cannot log in.";
        return fail(msg, 403);
    }

    const token = await signToken(user);
    await setAuthCookie(token);

    // Add data in tracking_history table 
    await logEvent({
        userId: user.id,
        role: user.role,
        category: "auth",
        event: "login",
        entityType: "users",
        entityId: user.id,
    });

    return ok({
        user: { id: user.id, user_code: user.user_code, name: user.name, role: user.role },
        redirect: dashboardPath(user.role),
    });
}