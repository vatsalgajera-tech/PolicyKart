import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { query, withTransaction } from "@/lib/db";
import { getApiUser } from "@/lib/auth";
import { logEvent } from "@/lib/tracking";
import { agentClaimDecisionSchema } from "@/lib/validators/claim";
import { parseWithSchema } from "@/lib/validators/parse";

export async function GET() {
  try {
    const agent = await getApiUser(["agent"]);
    if (!agent) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const claimsRes = await query(
      `SELECT
         cl.id, cl.application_id, cl.claim_type, cl.incident_date, cl.description,
         cl.claim_amount, cl.deduction_amount, cl.approved_amount, cl.status,
         cl.insurer_ref_no, cl.remarks, cl.settlement_details, cl.created_at, cl.updated_at,
         a.policy_number, a.sum_insured,
         p.name AS policy_name, cat.name AS category_name,
         cu.name AS customer_name, cu.mobile AS customer_mobile
       FROM claims cl
       JOIN applications a ON a.id = cl.application_id
       JOIN policies p ON p.id = a.policy_id
       JOIN categories cat ON cat.id = p.category_id
       JOIN users cu ON cu.id = a.customer_id
       WHERE a.agent_id = $1 AND a.deleted_at IS NULL
       ORDER BY cl.id DESC`,
      [agent.id]
    );

    const claimIds = claimsRes.rows.map((c) => c.id);
    const docsByClaim = new Map();
    const trackByClaim = new Map();
    const queriesByClaim = new Map();

    if (claimIds.length > 0) {
      const [docsRes, trackRes, queriesRes] = await Promise.all([
        query(
          `SELECT id, claim_id, document_type, file_path, file_name, mime_type, file_size, status, remarks, created_at
           FROM documents
           WHERE claim_id = ANY($1::bigint[]) AND deleted_at IS NULL
           ORDER BY id ASC`,
          [claimIds]
        ),
        query(
          `SELECT th.id, th.claim_id, th.event, th.remarks, th.created_at, u.name AS actor_name
           FROM tracking_history th
           LEFT JOIN users u ON u.id = th.user_id
           WHERE th.claim_id = ANY($1::bigint[])
           ORDER BY th.created_at ASC`,
          [claimIds]
        ),
        query(
          `SELECT q.id, q.claim_id, q.message, q.created_at, u.name AS sender_name, u.role AS sender_role
           FROM queries q
           JOIN users u ON u.id = q.sender_user_id
           WHERE q.claim_id = ANY($1::bigint[])
           ORDER BY q.created_at ASC`,
          [claimIds]
        ),
      ]);

      for (const d of docsRes.rows) {
        if (!docsByClaim.has(d.claim_id)) docsByClaim.set(d.claim_id, []);
        docsByClaim.get(d.claim_id).push(d);
      }
      for (const t of trackRes.rows) {
        if (!trackByClaim.has(t.claim_id)) trackByClaim.set(t.claim_id, []);
        trackByClaim.get(t.claim_id).push(t);
      }
      for (const q of queriesRes.rows) {
        if (!queriesByClaim.has(q.claim_id)) queriesByClaim.set(q.claim_id, []);
        queriesByClaim.get(q.claim_id).push(q);
      }
    }

    const claims = claimsRes.rows.map((c) => ({
      ...c,
      documents: docsByClaim.get(c.id) || [],
      timeline: trackByClaim.get(c.id) || [],
      queries: queriesByClaim.get(c.id) || [],
    }));

    return NextResponse.json({ claims });
  } catch (err) {
    console.error("agent/claims GET error:", err);
    return NextResponse.json({ message: "Failed to load claims." }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    const agent = await getApiUser(["agent"]);
    if (!agent) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const b = await req.json();
    const parsed = parseWithSchema(agentClaimDecisionSchema, b);
    if (!parsed.success) {
      return NextResponse.json({ message: parsed.message }, { status: 400 });
    }
    const { claimId, action } = parsed.data;

    const clRes = await query(
      `SELECT cl.id, cl.application_id, cl.status, cl.claim_amount, cl.settlement_details
       FROM claims cl
       JOIN applications a ON a.id = cl.application_id
       WHERE cl.id = $1 AND a.agent_id = $2
       LIMIT 1`,
      [claimId, agent.id]
    );
    const claim = clRes.rows[0];
    if (!claim) {
      return NextResponse.json({ message: "Claim not found." }, { status: 404 });
    }
    if (["approved", "rejected", "settled"].includes(claim.status)) {
      return NextResponse.json(
        { message: `Claim is already ${claim.status} and cannot be modified.` },
        { status: 400 }
      );
    }

    if (action === "approve") {
      const docsRes = await query(
        `SELECT id, status
         FROM documents
         WHERE claim_id = $1 AND deleted_at IS NULL`,
        [claim.id]
      );
      if (docsRes.rows.length === 0) {
        return NextResponse.json(
          { message: "At least one claim document must be verified before approving." },
          { status: 400 }
        );
      }
      const unverified = docsRes.rows.filter((d) => d.status !== "approved");
      if (unverified.length > 0) {
        return NextResponse.json(
          { message: "All uploaded claim documents must be verified before approving." },
          { status: 400 }
        );
      }

      const assessed = Number(b.assessed ?? claim.claim_amount ?? 0);
      const depreciation = Number(b.depreciation ?? 0);
      const deductible = Number(b.deductible ?? 0);
      const deductionAmount = Math.max(0, depreciation + deductible);
      const approvedAmount = Math.max(0, assessed - deductionAmount);
      const deductionReason = String(b.deductionReason || "").trim();
      const insurerRefNo = `INS-${nanoid(8).toUpperCase()}`;

      const mergedDetails = {
        ...(claim.settlement_details || {}),
        assessed,
        depreciation,
        deductible,
        deductionReason,
      };

      await query(
        `UPDATE claims
         SET status = 'approved',
             deduction_amount = $1,
             approved_amount = $2,
             insurer_ref_no = $3,
             remarks = $4,
             settlement_details = $5,
             updated_by = $6,
             updated_at = NOW()
         WHERE id = $7`,
        [
          deductionAmount,
          approvedAmount,
          insurerRefNo,
          deductionReason || "Insurer approval recorded",
          JSON.stringify(mergedDetails),
          agent.id,
          claim.id,
        ]
      );

      await logEvent({
        userId: agent.id,
        role: "agent",
        category: "claim",
        event: "claim_approved",
        entityType: "claims",
        entityId: claim.id,
        applicationId: claim.application_id,
        claimId: claim.id,
        fromStatus: claim.status,
        toStatus: "approved",
        remarks: `Insurer approval recorded (${insurerRefNo}) — Net payout ₹${approvedAmount.toLocaleString("en-IN")}`,
      });

      return NextResponse.json({ ok: true, insurerRefNo, approvedAmount });
    }

    if (action === "query") {
      const msg = String(b.message || "").trim();
      if (!msg) {
        return NextResponse.json({ message: "Query message is required." }, { status: 400 });
      }
      await withTransaction(async (client) => {
        await client.query(
          `INSERT INTO queries (claim_id, sender_user_id, message, created_by)
           VALUES ($1, $2, $3, $2)`,
          [claim.id, agent.id, msg]
        );
        await client.query(
          `UPDATE claims SET status = 'query', updated_by = $1, updated_at = NOW() WHERE id = $2`,
          [agent.id, claim.id]
        );
      });

      await logEvent({
        userId: agent.id,
        role: "agent",
        category: "query",
        event: "claim_query_raised",
        entityType: "claims",
        entityId: claim.id,
        applicationId: claim.application_id,
        claimId: claim.id,
        fromStatus: claim.status,
        toStatus: "query",
        remarks: `Query raised: ${msg}`,
      });

      return NextResponse.json({ ok: true });
    }

    if (action === "reject") {
      const reason = String(b.reason || "").trim();
      if (!reason) {
        return NextResponse.json({ message: "Rejection reason is required." }, { status: 400 });
      }
      await query(
        `UPDATE claims
         SET status = 'rejected',
             approved_amount = 0,
             deduction_amount = 0,
             remarks = $1,
             updated_by = $2,
             updated_at = NOW()
         WHERE id = $3`,
        [reason, agent.id, claim.id]
      );

      await logEvent({
        userId: agent.id,
        role: "agent",
        category: "claim",
        event: "claim_rejected",
        entityType: "claims",
        entityId: claim.id,
        applicationId: claim.application_id,
        claimId: claim.id,
        fromStatus: claim.status,
        toStatus: "rejected",
        remarks: `Claim rejected: ${reason}`,
      });

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ message: "Invalid action." }, { status: 400 });
  } catch (err) {
    console.error("agent/claims PATCH error:", err);
    return NextResponse.json({ message: "Failed to update claim." }, { status: 500 });
  }
}
