import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";

export async function GET() {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const res = await query(`
      SELECT
        u.id,
        u.user_code,
        u.name,
        u.email,
        u.mobile,
        u.basic_details,
        u.created_at,
        COALESCE(
          (SELECT COUNT(*)::int FROM applications a WHERE a.customer_id = u.id),
          0
        ) AS applications_count,
        COALESCE(
          (SELECT COUNT(*)::int FROM applications a WHERE a.customer_id = u.id AND a.status = 'approved'),
          0
        ) AS active_policies_count
      FROM users u
      WHERE u.role = 'customer' AND u.deleted_at IS NULL
      ORDER BY u.id DESC
    `);

    return NextResponse.json({ customers: res.rows });
  } catch (err) {
    console.error("admin/customers GET error:", err);
    return NextResponse.json({ message: "Failed to load customers" }, { status: 500 });
  }
}
