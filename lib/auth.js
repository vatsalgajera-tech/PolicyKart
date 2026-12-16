import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { query } from "@/lib/db";

const COOKIE_NAME = "pk_token";
const MAX_AGE = 60 * 60 * 8; // 8 hours

function secretKey() {
    const s = process.env.JWT_SECRET;
    if (!s) throw new Error("JWT_SECRET is missing in .env.local");
    return new TextEncoder().encode(s);
}

export function dashboardPath(role) {
    return { admin: "/admin/dashboard", agent: "/agent/dashboard", customer: "/customer/dashboard" }[role] || "/login";
}

export async function signToken(user) {
    return new SignJWT({ role: user.role, name: user.name })
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(String(user.id))
        .setIssuedAt()
        .setExpirationTime(`${MAX_AGE}s`)
        .sign(secretKey());
}

export async function setAuthCookie(token) {
    (await cookies()).set(COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: MAX_AGE,
    });
}

export async function clearAuthCookie() {
    (await cookies()).delete(COOKIE_NAME);
}

// Returns the logged-in user (fresh from DB) or null
export async function getCurrentUser() {
    const token = (await cookies()).get(COOKIE_NAME)?.value;
    if (!token) return null;
    try {
        const { payload } = await jwtVerify(token, secretKey());
        const { rows } = await query(
            `SELECT id, user_code, role, name, email, mobile, agent_status
         FROM users WHERE id = $1 AND deleted_at IS NULL`,
            [payload.sub]
        );
        const user = rows[0];
        if (!user) return null;
        if (user.role === "agent" && user.agent_status !== "approved") return null; // suspended later = blocked
        return user;
    } catch {
        return null;
    }
}

// For pages/layouts: redirects if not logged in or wrong role
export async function requireRole(role) {
    const user = await getCurrentUser();
    if (!user) redirect("/login");
    if (user.role !== role) redirect(dashboardPath(user.role));
    return user;
}

// For API routes: returns user or null (caller sends 401/403)
export async function getApiUser(allowedRoles) {
    const user = await getCurrentUser();
    if (!user) return null;
    if (allowedRoles && !allowedRoles.includes(user.role)) return null;
    return user;
}