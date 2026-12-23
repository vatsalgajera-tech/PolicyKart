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
        COALESCE(ag_cir.name, ag_creator.name) AS agent_name,
        COALESCE(ag_cir.user_code, ag_creator.user_code) AS agent_code,
        COALESCE(ag_cir.email, ag_creator.email) AS agent_email,
        COALESCE(
          (SELECT COUNT(*)::int FROM applications a WHERE a.customer_id = u.id AND a.deleted_at IS NULL),
          0
        ) AS applications_count,
        COALESCE(
          (SELECT COUNT(*)::int FROM applications a WHERE a.customer_id = u.id AND a.status = 'approved' AND a.deleted_at IS NULL),
          0
        ) AS active_policies_count
      FROM users u
      LEFT JOIN LATERAL (
        SELECT ag.id, ag.name, ag.user_code, ag.email
        FROM customer_insure_require cir
        JOIN users ag ON ag.id = cir.agent_user_id AND ag.deleted_at IS NULL
        WHERE cir.customer_user_id = u.id AND cir.deleted_at IS NULL
        ORDER BY cir.created_at ASC
        LIMIT 1
      ) ag_cir ON TRUE
      LEFT JOIN users ag_creator
        ON ag_creator.id = u.created_by
        AND ag_creator.role = 'agent'
        AND ag_creator.deleted_at IS NULL
      WHERE u.role = 'customer' AND u.deleted_at IS NULL
      ORDER BY u.id DESC
    `);

    return NextResponse.json({ customers: res.rows });
  } catch (err) {
    console.error("admin/customers GET error:", err);
    return NextResponse.json({ message: "Failed to load customers" }, { status: 500 });
  }
}
