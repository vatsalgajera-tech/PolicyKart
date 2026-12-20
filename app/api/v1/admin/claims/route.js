import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";

export async function GET() {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const claimsRes = await query(
      `SELECT
         cl.id, cl.application_id, cl.claim_type, cl.incident_date, cl.description,
         cl.claim_amount, cl.deduction_amount, cl.approved_amount, cl.status,
         cl.insurer_ref_no, cl.remarks, cl.settlement_details, cl.created_at,
         a.policy_number, a.sum_insured,
         p.name AS policy_name, cat.name AS category_name,
         cu.name AS customer_name, cu.mobile AS customer_mobile,
         ag.name AS agent_name
       FROM claims cl
       JOIN applications a ON a.id = cl.application_id
       JOIN policies p ON p.id = a.policy_id
       JOIN categories cat ON cat.id = p.category_id
       JOIN users cu ON cu.id = a.customer_id
       JOIN users ag ON ag.id = a.agent_id
       WHERE a.deleted_at IS NULL
       ORDER BY cl.id DESC`
    );

    const claimIds = claimsRes.rows.map((c) => c.id);
    const docsByClaim = new Map();
    const trackByClaim = new Map();

    if (claimIds.length > 0) {
      const [docsRes, trackRes] = await Promise.all([
        query(
          `SELECT id, claim_id, document_type, file_path, file_name, mime_type, status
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
      ]);

      for (const d of docsRes.rows) {
        if (!docsByClaim.has(d.claim_id)) docsByClaim.set(d.claim_id, []);
        docsByClaim.get(d.claim_id).push(d);
      }
      for (const t of trackRes.rows) {
        if (!trackByClaim.has(t.claim_id)) trackByClaim.set(t.claim_id, []);
        trackByClaim.get(t.claim_id).push(t);
      }
    }

    const claims = claimsRes.rows.map((c) => ({
      ...c,
      documents: docsByClaim.get(c.id) || [],
      timeline: trackByClaim.get(c.id) || [],
    }));

    return NextResponse.json({ claims });
  } catch (err) {
    console.error("admin/claims GET error:", err);
    return NextResponse.json({ message: "Failed to load claims." }, { status: 500 });
  }
}
