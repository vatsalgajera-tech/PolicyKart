import { NextResponse } from "next/server";
import { query, withTransaction } from "@/lib/db";
import { getApiUser } from "@/lib/auth";
import { adminAgentUpdateSchema } from "@/lib/validators/catalog";
import { positiveIdSchema } from "@/lib/validators/customer";
import { parseWithSchema } from "@/lib/validators/parse";

export async function PATCH(req, context) {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const { id } = await context.params;
    const parsedId = parseWithSchema(positiveIdSchema, id);
    if (!parsedId.success) {
      return NextResponse.json({ message: parsedId.message }, { status: 400 });
    }
    const agentId = parsedId.data;

    const parsedBody = parseWithSchema(adminAgentUpdateSchema, await req.json());
    if (!parsedBody.success) {
      return NextResponse.json({ message: parsedBody.message }, { status: 400 });
    }
    const body = parsedBody.data;

    // 1. KYC document approval / rejection
    if (body.kycStatus) {
      await query(
        `UPDATE documents
         SET status = $1, updated_by = $2, updated_at = NOW()
         WHERE owner_user_id = $3 AND document_type = 'kyc_license'`,
        [body.kycStatus, admin.id, agentId]
      );

      if (body.kycStatus === "rejected") {
        await query(
          `UPDATE users
           SET agent_status = 'rejected',
               status_reason = 'KYC document rejected.',
               updated_by = $1,
               updated_at = NOW()
           WHERE id = $2 AND role = 'agent'`,
          [admin.id, agentId]
        );
      }
    }

    // 1.5. Registration fee payment verification / rejection
    if (body.paymentStatus) {
      const existingFee = await query(
        `SELECT id FROM payments
         WHERE payer_user_id = $1 AND payment_type = 'registration_fee'
         ORDER BY id DESC LIMIT 1`,
        [agentId]
      );

      if (existingFee.rows[0]) {
        await query(
          `UPDATE payments
           SET status = $1,
               gateway_txn_id = CASE
                 WHEN $1 = 'success' AND gateway_txn_id IS NULL THEN $2
                 ELSE gateway_txn_id
               END,
               updated_by = $3,
               updated_at = NOW()
           WHERE id = $4`,
          [body.paymentStatus, `TXN_ADMIN_VERIFIED_${agentId}_${Date.now()}`, admin.id, existingFee.rows[0].id]
        );
      } else {
        const settingRes = await query(
          `SELECT registration_fee FROM settings ORDER BY id DESC LIMIT 1`
        );
        const regFee = Number(settingRes.rows[0]?.registration_fee ?? 1500);
        await query(
          `INSERT INTO payments
             (payer_user_id, application_id, payment_type, amount, status, gateway_order_id, gateway_txn_id, created_by, updated_by)
           VALUES ($1, NULL, 'registration_fee', $2, $3, $4, $5, $6, $6)`,
          [
            agentId,
            regFee,
            body.paymentStatus,
            `ORD-REG-${agentId}-${Date.now()}`,
            body.paymentStatus === "success" ? `TXN_ADMIN_VERIFIED_${agentId}_${Date.now()}` : null,
            admin.id,
          ]
        );
      }

      if (body.paymentStatus === "failed") {
        await query(
          `UPDATE users
           SET agent_status = 'rejected',
               status_reason = 'Registration fee payment rejected / not received.',
               updated_by = $1,
               updated_at = NOW()
           WHERE id = $2 AND role = 'agent'`,
          [admin.id, agentId]
        );
      }
    }

    // 2. Company-by-company approval / rejection
    if (body.companyId && body.companyStatus) {
      await query(
        `UPDATE agent_companies
         SET status = $1, updated_by = $2, updated_at = NOW()
         WHERE agent_id = $3 AND company_id = $4`,
        [body.companyStatus, admin.id, agentId, body.companyId]
      );

      if (body.companyStatus === "rejected") {
        await query(
          `UPDATE users
           SET agent_status = 'rejected',
               status_reason = 'One or more company partnerships were rejected.',
               updated_by = $1,
               updated_at = NOW()
           WHERE id = $2 AND role = 'agent'`,
          [admin.id, agentId]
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
            [agentId]
          ),
          query(
            `SELECT status FROM documents
             WHERE owner_user_id = $1 AND document_type = 'kyc_license'
             ORDER BY id DESC LIMIT 1`,
            [agentId]
          ),
          query(
            `SELECT status FROM agent_companies
             WHERE agent_id = $1 AND deleted_at IS NULL`,
            [agentId]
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
        [body.agentStatus, body.reason || null, admin.id, agentId]
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("admin/agents/[id] PATCH error:", err);
    return NextResponse.json({ message: "Failed to update agent" }, { status: 500 });
  }
}

export async function DELETE(_req, context) {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const { id } = await context.params;
    const parsedId = parseWithSchema(positiveIdSchema, id);
    if (!parsedId.success) {
      return NextResponse.json({ message: parsedId.message }, { status: 400 });
    }
    const agentId = parsedId.data;

    await withTransaction(async (client) => {
      const refRes = await client.query(
        `SELECT (
           EXISTS (SELECT 1 FROM applications WHERE agent_id = $1)
           OR EXISTS (SELECT 1 FROM payments WHERE payer_user_id = $1)
           OR EXISTS (SELECT 1 FROM shared_links WHERE agent_id = $1)
           OR EXISTS (SELECT 1 FROM documents WHERE owner_user_id = $1)
           OR EXISTS (SELECT 1 FROM queries WHERE sender_user_id = $1)
           OR EXISTS (SELECT 1 FROM tracking_history WHERE user_id = $1)
         ) AS has_refs`,
        [agentId]
      );

      if (refRes.rows[0]?.has_refs) {
        await client.query(
          `UPDATE agent_companies SET deleted_at = NOW(), deleted_by = $1 WHERE agent_id = $2 AND deleted_at IS NULL`,
          [admin.id, agentId]
        );
        await client.query(
          `UPDATE customer_insure_require SET deleted_at = NOW(), deleted_by = $1 WHERE agent_user_id = $2 AND deleted_at IS NULL`,
          [admin.id, agentId]
        );
        await client.query(
          `UPDATE users SET deleted_at = NOW(), deleted_by = $1, updated_at = NOW() WHERE id = $2 AND role = 'agent'`,
          [admin.id, agentId]
        );
      } else {
        await client.query(`DELETE FROM agent_companies WHERE agent_id = $1`, [agentId]);
        await client.query(`DELETE FROM customer_insure_require WHERE agent_user_id = $1`, [agentId]);
        await client.query(`DELETE FROM users WHERE id = $1 AND role = 'agent'`, [agentId]);
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("admin/agents/[id] DELETE error:", err);
    return NextResponse.json({ message: "Failed to delete agent" }, { status: 500 });
  }
}
