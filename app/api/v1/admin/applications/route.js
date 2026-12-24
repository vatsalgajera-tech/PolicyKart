import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";
import { filterDocumentsForCategory } from "@/lib/documents";

export async function GET() {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const appsRes = await query(
      `SELECT
         a.id, a.status, a.form_data, a.sum_insured, a.premium_amount, a.tax_fee_amount,
         a.term_months, a.payment_frequency, a.policy_number, a.reject_reason,
         a.approved_at, a.valid_from, a.created_at, a.updated_at, a.payment_id,
         p.name AS policy_name, p.uin AS policy_uin,
         c.name AS company_name, cat.name AS category_name,
         cu.name AS customer_name, cu.mobile AS customer_mobile, cu.email AS customer_email, cu.user_code AS customer_code,
         ag.name AS agent_name, ag.user_code AS agent_code,
         pay.status AS payment_status, pay.gateway_order_id
       FROM applications a
       JOIN policies p ON p.id = a.policy_id
       JOIN companies c ON c.id = p.company_id
       JOIN categories cat ON cat.id = p.category_id
       JOIN users cu ON cu.id = a.customer_id
       JOIN users ag ON ag.id = a.agent_id
       LEFT JOIN payments pay ON pay.id = a.payment_id
       WHERE a.deleted_at IS NULL
       ORDER BY a.updated_at DESC, a.id DESC`
    );

    const appIds = appsRes.rows.map((r) => r.id);
    const docsByApp = new Map();
    const trackByApp = new Map();

    if (appIds.length > 0) {
      const [docsRes, trackRes] = await Promise.all([
        query(
          `SELECT id, application_id, document_type, file_path, file_name, mime_type, status
           FROM documents
           WHERE application_id = ANY($1::bigint[]) AND deleted_at IS NULL
           ORDER BY id ASC`,
          [appIds]
        ),
        query(
          `SELECT th.id, th.application_id, th.event, th.remarks, th.created_at, u.name AS actor_name
           FROM tracking_history th
           LEFT JOIN users u ON u.id = th.user_id
           WHERE th.application_id = ANY($1::bigint[])
           ORDER BY th.created_at ASC`,
          [appIds]
        ),
      ]);

      for (const d of docsRes.rows) {
        if (!docsByApp.has(d.application_id)) docsByApp.set(d.application_id, []);
        docsByApp.get(d.application_id).push(d);
      }
      for (const t of trackRes.rows) {
        if (!trackByApp.has(t.application_id)) trackByApp.set(t.application_id, []);
        trackByApp.get(t.application_id).push(t);
      }
    }

    const applications = appsRes.rows.map((a) => ({
      ...a,
      payable_amount: Number(a.premium_amount || 0) + Number(a.tax_fee_amount || 0),
      documents: filterDocumentsForCategory(docsByApp.get(a.id), a.category_name),
      timeline: trackByApp.get(a.id) || [],
    }));

    return NextResponse.json({ applications });
  } catch (err) {
    console.error("admin/applications GET error:", err);
    return NextResponse.json({ message: "Failed to load applications." }, { status: 500 });
  }
}
