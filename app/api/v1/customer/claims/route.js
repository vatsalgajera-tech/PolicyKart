import { NextResponse } from "next/server";
import { query, withTransaction } from "@/lib/db";
import { getApiUser } from "@/lib/auth";
import { logEvent } from "@/lib/tracking";

export async function GET() {
  try {
    const customer = await getApiUser(["customer"]);
    if (!customer) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const [policiesRes, claimsRes] = await Promise.all([
      query(
        `SELECT
           a.id AS application_id, a.policy_number, a.sum_insured,
           p.name AS policy_name, cat.name AS category_name
         FROM applications a
         JOIN policies p ON p.id = a.policy_id
         JOIN categories cat ON cat.id = p.category_id
         WHERE a.customer_id = $1 AND a.status = 'approved'
         ORDER BY a.approved_at DESC, a.id DESC`,
        [customer.id]
      ),
      query(
        `SELECT
           cl.id, cl.application_id, cl.claim_type, cl.incident_date, cl.description,
           cl.claim_amount, cl.approved_amount, cl.status, cl.remarks,
           cl.settlement_details, cl.created_at, cl.updated_at,
           a.policy_number, p.name AS policy_name, cat.name AS category_name
         FROM claims cl
         JOIN applications a ON a.id = cl.application_id
         JOIN policies p ON p.id = a.policy_id
         JOIN categories cat ON cat.id = p.category_id
         WHERE a.customer_id = $1
         ORDER BY cl.id DESC`,
        [customer.id]
      ),
    ]);

    const claimIds = claimsRes.rows.map((c) => c.id);
    let docsByClaim = new Map();
    let trackByClaim = new Map();
    let queriesByClaim = new Map();

    if (claimIds.length > 0) {
      const [docsRes, trackRes, queriesRes] = await Promise.all([
        query(
          `SELECT id, claim_id, document_type, file_path, file_name, status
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

    return NextResponse.json({
      customerName: customer.name,
      activePolicies: policiesRes.rows,
      claims,
    });
  } catch (err) {
    console.error("customer/claims GET error:", err);
    return NextResponse.json({ message: "Failed to load claims." }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const customer = await getApiUser(["customer"]);
    if (!customer) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const b = await req.json();
    const applicationId = Number(b.applicationId);
    const claimAmount = Number(b.claimAmount || 0);
    const incidentDate = String(b.incidentDate || "").trim();
    const description = String(b.description || "").trim();
    const status = b.isDraft ? "draft" : "submitted";
    const documentIds = Array.isArray(b.documentIds) ? b.documentIds.map(Number).filter(Boolean) : [];

    if (!applicationId || !incidentDate || !description || claimAmount <= 0) {
      return NextResponse.json(
        { message: "Active policy, incident date, claim amount, and description are required." },
        { status: 400 }
      );
    }

    const appRes = await query(
      `SELECT id FROM applications WHERE id = $1 AND customer_id = $2 AND status = 'approved' LIMIT 1`,
      [applicationId, customer.id]
    );
    if (appRes.rows.length === 0) {
      return NextResponse.json({ message: "Active policy not found." }, { status: 404 });
    }

    const existingClaim = await query(
      `SELECT id FROM claims WHERE application_id = $1 LIMIT 1`,
      [applicationId]
    );
    if (existingClaim.rows.length > 0) {
      return NextResponse.json(
        { message: `A claim (CLM-${existingClaim.rows[0].id}) has already been submitted for this policy.` },
        { status: 409 }
      );
    }

    const claim = await withTransaction(async (client) => {
      const ins = await client.query(
        `INSERT INTO claims (
           application_id, claim_type, incident_date, description, claim_amount,
           status, settlement_details, created_by, updated_by
         ) VALUES ($1, $2, $3::date, $4, $5, $6, $7, $8, $8)
         RETURNING id, status`,
        [
          applicationId,
          String(b.claimType || "standard").slice(0, 40),
          incidentDate,
          description,
          claimAmount,
          status,
          JSON.stringify(b.details || {}),
          customer.id,
        ]
      );
      const claimRow = ins.rows[0];

      if (documentIds.length > 0) {
        await client.query(
          `UPDATE documents
           SET claim_id = $1, application_id = $2, updated_at = NOW(), updated_by = $3
           WHERE id = ANY($4::bigint[]) AND owner_user_id = $3`,
          [claimRow.id, applicationId, customer.id, documentIds]
        );
      }

      return claimRow;
    });

    await logEvent({
      userId: customer.id,
      role: "customer",
      category: "claim",
      event: status === "draft" ? "claim_saved_draft" : "claim_submitted",
      entityType: "claims",
      entityId: claim.id,
      applicationId,
      claimId: claim.id,
      toStatus: status,
      remarks:
        status === "draft"
          ? `Claim CLM-${claim.id} saved as draft`
          : `Claim CLM-${claim.id} submitted for ₹${claimAmount.toLocaleString("en-IN")}`,
    });

    return NextResponse.json({ ok: true, claim }, { status: 201 });
  } catch (err) {
    console.error("customer/claims POST error:", err);
    return NextResponse.json({ message: "Failed to submit claim." }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    const customer = await getApiUser(["customer"]);
    if (!customer) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const b = await req.json();
    const claimId = Number(b.claimId);
    const action = b.action;
    if (!claimId || !action) {
      return NextResponse.json({ message: "claimId and action are required." }, { status: 400 });
    }

    const clRes = await query(
      `SELECT cl.id, cl.application_id, cl.status
       FROM claims cl
       JOIN applications a ON a.id = cl.application_id
       WHERE cl.id = $1 AND a.customer_id = $2
       LIMIT 1`,
      [claimId, customer.id]
    );
    const claim = clRes.rows[0];
    if (!claim) {
      return NextResponse.json({ message: "Claim not found." }, { status: 404 });
    }

    if (action === "reply_query") {
      if (claim.status !== "query") {
        return NextResponse.json(
          { message: "This claim is not currently awaiting a query reply." },
          { status: 400 }
        );
      }
      const msg = String(b.message || "").trim();
      if (!msg) {
        return NextResponse.json({ message: "Reply message is required." }, { status: 400 });
      }
      const documentIds = Array.isArray(b.documentIds)
        ? b.documentIds.map(Number).filter(Boolean)
        : [];

      await withTransaction(async (client) => {
        await client.query(
          `INSERT INTO queries (claim_id, sender_user_id, message, created_by)
           VALUES ($1, $2, $3, $2)`,
          [claim.id, customer.id, msg]
        );
        if (documentIds.length > 0) {
          await client.query(
            `UPDATE documents
             SET claim_id = $1, application_id = $2, updated_at = NOW(), updated_by = $3
             WHERE id = ANY($4::bigint[]) AND owner_user_id = $3`,
            [claim.id, claim.application_id, customer.id, documentIds]
          );
        }
        await client.query(
          `UPDATE claims
           SET status = 'pending', updated_by = $1, updated_at = NOW()
           WHERE id = $2`,
          [customer.id, claim.id]
        );
      });

      await logEvent({
        userId: customer.id,
        role: "customer",
        category: "query",
        event: "claim_query_replied",
        entityType: "claims",
        entityId: claim.id,
        applicationId: claim.application_id,
        claimId: claim.id,
        fromStatus: "query",
        toStatus: "pending",
        remarks: `Customer replied to query: ${msg}`,
      });

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ message: "Invalid action." }, { status: 400 });
  } catch (err) {
    console.error("customer/claims PATCH error:", err);
    return NextResponse.json({ message: "Failed to update claim." }, { status: 500 });
  }
}
