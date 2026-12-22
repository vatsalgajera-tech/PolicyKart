import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";
import { logEvent } from "@/lib/tracking";
import { companyRequestDecisionSchema } from "@/lib/validators/catalog";
import { parseWithSchema } from "@/lib/validators/parse";

export async function GET() {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const res = await query(`
      SELECT
        ac.agent_id,
        ac.company_id,
        ac.agent_code,
        ac.status,
        ac.reject_reason,
        ac.created_at,
        ac.updated_at,
        u.user_code AS agent_user_code,
        u.name AS agent_name,
        u.email AS agent_email,
        u.mobile AS agent_mobile,
        u.license_no AS agent_license_no,
        u.agent_status,
        u.basic_details AS agent_basic_details,
        c.name AS company_name,
        c.short_code AS company_short_code,
        c.irdai_reg_no AS company_irdai_reg_no,
        c.insurance_types AS company_insurance_types
      FROM agent_companies ac
      JOIN users u ON u.id = ac.agent_id AND u.deleted_at IS NULL
      JOIN companies c ON c.id = ac.company_id AND c.deleted_at IS NULL
      WHERE ac.deleted_at IS NULL
        AND u.agent_status = 'approved'
      ORDER BY
        CASE ac.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,
        ac.updated_at DESC
    `);

    return NextResponse.json({ requests: res.rows });
  } catch (err) {
    console.error("admin/company-requests GET error:", err);
    return NextResponse.json({ message: "Failed to load company requests" }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const parsed = parseWithSchema(companyRequestDecisionSchema, await req.json());
    if (!parsed.success) {
      return NextResponse.json({ message: parsed.message }, { status: 400 });
    }
    const { agentId, companyId, status, rejectReason } = parsed.data;

    const reason = status === "rejected" ? String(rejectReason || "").trim() || "Rejected by admin." : null;

    const prevRes = await query(
      `SELECT ac.status, u.agent_status
       FROM agent_companies ac
       JOIN users u ON u.id = ac.agent_id AND u.deleted_at IS NULL
       WHERE ac.agent_id = $1 AND ac.company_id = $2 AND ac.deleted_at IS NULL`,
      [Number(agentId), Number(companyId)]
    );
    if (!prevRes.rows[0]) {
      return NextResponse.json({ message: "Company request not found" }, { status: 404 });
    }
    if (status === "approved" && prevRes.rows[0].agent_status !== "approved") {
      return NextResponse.json(
        { message: "Agent must be approved before their company request can be approved." },
        { status: 400 }
      );
    }
    const fromStatus = prevRes.rows[0].status;

    await query(
      `UPDATE agent_companies
       SET status = $1,
           reject_reason = $2,
           updated_by = $3,
           updated_at = NOW()
       WHERE agent_id = $4 AND company_id = $5 AND deleted_at IS NULL`,
      [status, reason, admin.id, Number(agentId), Number(companyId)]
    );

    await logEvent({
      userId: admin.id,
      role: "admin",
      category: "agent",
      event: status === "approved" ? "company_request_approved" : "company_request_rejected",
      entityType: "agent_companies",
      entityId: Number(companyId),
      fromStatus,
      toStatus: status,
      remarks: reason,
      details: { agentId: Number(agentId), companyId: Number(companyId) },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("admin/company-requests PATCH error:", err);
    return NextResponse.json({ message: "Failed to update company request" }, { status: 500 });
  }
}
