import { query } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { signToken, setAuthCookie, dashboardPath } from "@/lib/auth";
import { logEvent } from "@/lib/tracking";
import { ok, fail } from "@/lib/response";

const ROLES = ["admin", "agent", "customer"];

export async function POST(request) {
    let body;
    try {
        body = await request.json();
    } catch {
        return fail("Invalid request", 400);
    }

    const role = String(body.role || "").toLowerCase();
    const identifier = String(body.identifier || "").trim();
    const password = String(body.password || "");

    if (!ROLES.includes(role) || !identifier || !password) {
        return fail("Role, ID/email and password are required", 400);
    }

    // Throttle: max 5 failed attempts in 15 minutes (NFR-7)
    // const { rows: [t] } = await query(
    //     `SELECT count(*)::int AS n FROM tracking_history
    //   WHERE category = 'auth' AND event = 'login_failed'
    //     AND details->>'identifier' = $1
    //     AND created_at > now() - interval '15 minutes'`,
    //     [identifier.toLowerCase()]
    // );
    // if (t.n >= 5) return fail("Too many failed attempts. Try again after 15 minutes.", 429);

    const { rows } = await query(
        `SELECT id, user_code, role, name, password_hash, agent_status, status_reason
       FROM users
      WHERE role = $1 AND deleted_at IS NULL
        AND (lower(email) = lower($2) OR mobile = $2 OR upper(user_code) = upper($2))
      LIMIT 1`,
        [role, identifier]
    );
    const user = rows[0];

    const valid = user && user.password_hash && (await verifyPassword(password, user.password_hash));
    if (!valid) {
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
            rejected: `Your registration was rejected. ${user.status_reason || ""}`.trim(),
            suspended: `Your account is suspended. ${user.status_reason || ""}`.trim(),
        }[user.agent_status] || "Your account cannot log in.";
        return fail(msg, 403);
    }

    const token = await signToken(user);
    await setAuthCookie(token);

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