import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export async function GET() {
  try {
    await requireRole("admin");

    const agentsRes = await query(`
      SELECT
        u.id,
        u.user_code,
        u.name,
        u.email,
        u.mobile,
        u.license_no,
        u.agent_status,
        u.status_reason,
        u.basic_details,
        u.created_at,
        COALESCE(
          (SELECT SUM(a.premium_amount)
           FROM applications a
           WHERE a.agent_id = u.id AND a.status = 'approved'),
          0
        ) AS premium_sold,
        (SELECT p.status
         FROM payments p
         WHERE p.payer_user_id = u.id AND p.payment_type = 'registration_fee'
         ORDER BY p.id DESC LIMIT 1) AS reg_fee_status,
        (SELECT p.amount
         FROM payments p
         WHERE p.payer_user_id = u.id AND p.payment_type = 'registration_fee'
         ORDER BY p.id DESC LIMIT 1) AS reg_fee_amount,
        (SELECT d.file_path
         FROM documents d
         WHERE d.owner_user_id = u.id AND d.document_type = 'kyc_license'
         ORDER BY d.id DESC LIMIT 1) AS kyc_file,
        (SELECT d.status
         FROM documents d
         WHERE d.owner_user_id = u.id AND d.document_type = 'kyc_license'
         ORDER BY d.id DESC LIMIT 1) AS kyc_status
      FROM users u
      WHERE u.role = 'agent' AND u.deleted_at IS NULL
      ORDER BY u.id DESC
    `);

    const compRes = await query(`
      SELECT
        ac.agent_id,
        ac.company_id,
        ac.agent_code,
        ac.status,
        c.name AS company_name
      FROM agent_companies ac
      JOIN companies c ON c.id = ac.company_id
      WHERE ac.deleted_at IS NULL
      ORDER BY c.id ASC
    `);

    const compByAgent = new Map();
    for (const row of compRes.rows) {
      if (!compByAgent.has(row.agent_id)) compByAgent.set(row.agent_id, []);
      compByAgent.get(row.agent_id).push(row);
    }

    const agents = agentsRes.rows.map((a) => ({
      ...a,
      companies: compByAgent.get(a.id) || [],
    }));

    return NextResponse.json({ agents });
  } catch (err) {
    console.error("admin/agents GET error:", err);
    return NextResponse.json({ message: "Failed to load agents" }, { status: 500 });
  }
}
