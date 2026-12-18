import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";

export async function PATCH(req, context) {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const { id } = await context.params;
    const body = await req.json();

    // 1. KYC document approval / rejection
    if (body.kycStatus) {
      await query(
        `UPDATE documents
         SET status = $1, updated_by = $2, updated_at = NOW()
         WHERE owner_user_id = $3 AND document_type = 'kyc_license'`,
        [body.kycStatus, admin.id, id]
      );

      if (body.kycStatus === "rejected") {
        await query(
          `UPDATE users
           SET agent_status = 'rejected',
               status_reason = 'KYC document rejected.',
               updated_by = $1,
               updated_at = NOW()
           WHERE id = $2 AND role = 'agent'`,
          [admin.id, id]
        );
      }
    }

    // 2. Company-by-company approval / rejection
    if (body.companyId && body.companyStatus) {
      await query(
        `UPDATE agent_companies
         SET status = $1, updated_by = $2, updated_at = NOW()
         WHERE agent_id = $3 AND company_id = $4`,
        [body.companyStatus, admin.id, id, body.companyId]
      );

      if (body.companyStatus === "rejected") {
        await query(
          `UPDATE users
           SET agent_status = 'rejected',
               status_reason = 'One or more company partnerships were rejected.',
               updated_by = $1,
               updated_at = NOW()
           WHERE id = $2 AND role = 'agent'`,
          [admin.id, id]
        );
      }
    }

    // 3. Overall agent status update
    if (body.agentStatus) {
      if (body.agentStatus === "approved") {
        const [feeRes, kycRes, compRes] = await Promise.all([
          query(
            `SELECT status FROM payments
             WHERE payer_user_id = $1 AND payment_type = 'registration_fee'
             ORDER BY id DESC LIMIT 1`,
            [id]
          ),
          query(
            `SELECT status FROM documents
             WHERE owner_user_id = $1 AND document_type = 'kyc_license'
             ORDER BY id DESC LIMIT 1`,
            [id]
          ),
          query(
            `SELECT status FROM agent_companies
             WHERE agent_id = $1 AND deleted_at IS NULL`,
            [id]
          ),
        ]);

        const feeOk = feeRes.rows[0]?.status === "success";
        const kycOk = kycRes.rows[0]?.status === "approved";
        const allCompOk =
          compRes.rows.length > 0 &&
          compRes.rows.every((c) => c.status === "approved");

        if (!feeOk || !kycOk || !allCompOk) {
          return NextResponse.json(
            {
              message:
                "Agent can only be approved when registration fee is paid, KYC is approved, and all companies are approved.",
            },
            { status: 400 }
          );
        }
      }

      await query(
        `UPDATE users
         SET agent_status = $1, status_reason = $2, updated_by = $3, updated_at = NOW()
         WHERE id = $4 AND role = 'agent'`,
        [body.agentStatus, body.reason || null, admin.id, id]
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("admin/agents/[id] PATCH error:", err);
    return NextResponse.json({ message: "Failed to update agent" }, { status: 500 });
  }
}
