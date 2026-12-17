import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export async function PATCH(req, context) {
  try {
    const admin = await requireRole("admin");
    const { id } = await context.params;
    const body = await req.json();

    if (body.agentStatus) {
      await query(
        `UPDATE users
         SET agent_status = $1, status_reason = $2, updated_by = $3, updated_at = NOW()
         WHERE id = $4 AND role = 'agent'`,
        [body.agentStatus, body.reason || null, admin.id, id]
      );

      if (body.agentStatus === "approved") {
        await query(
          `UPDATE documents
           SET status = 'approved', updated_by = $1, updated_at = NOW()
           WHERE owner_user_id = $2 AND document_type = 'kyc_license'`,
          [admin.id, id]
        );
      }
    }

    if (body.companyId && body.companyStatus) {
      await query(
        `UPDATE agent_companies
         SET status = $1, updated_by = $2, updated_at = NOW()
         WHERE agent_id = $3 AND company_id = $4`,
        [body.companyStatus, admin.id, id, body.companyId]
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("admin/agents/[id] PATCH error:", err);
    return NextResponse.json({ message: "Failed to update agent" }, { status: 500 });
  }
}
