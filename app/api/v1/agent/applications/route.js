import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { query, withTransaction } from "@/lib/db";
import { getApiUser } from "@/lib/auth";
import { logEvent } from "@/lib/tracking";
import { filterDocumentsForCategory } from "@/lib/documents";
import { agentApplicationDecisionSchema } from "@/lib/validators/application";
import { parseWithSchema } from "@/lib/validators/parse";

export async function GET() {
  try {
    const agent = await getApiUser(["agent"]);
    if (!agent) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const appsRes = await query(
      `SELECT
         a.id, a.status, a.form_data, a.sum_insured, a.premium_amount, a.tax_fee_amount,
         a.term_months, a.payment_frequency, a.policy_number, a.reject_reason,
         a.approved_at, a.valid_from, a.created_at, a.updated_at, a.payment_id,
         p.name AS policy_name, p.uin AS policy_uin, p.commission_rate AS policy_commission_rate,
         c.name AS company_name, cat.name AS category_name,
         cu.name AS customer_name, cu.mobile AS customer_mobile, cu.email AS customer_email, cu.user_code AS customer_code,
         pay.status AS payment_status, pay.gateway_order_id
       FROM applications a
       JOIN policies p ON p.id = a.policy_id
       JOIN companies c ON c.id = p.company_id
       JOIN categories cat ON cat.id = p.category_id
       JOIN users cu ON cu.id = a.customer_id
       LEFT JOIN payments pay ON pay.id = a.payment_id
       WHERE a.agent_id = $1 AND a.deleted_at IS NULL
       ORDER BY a.updated_at DESC, a.id DESC`,
      [agent.id]
    );

    const appIds = appsRes.rows.map((r) => r.id);
    if (appIds.length === 0) {
      return NextResponse.json({ applications: [] });
    }

    const [docsRes, queriesRes, trackRes] = await Promise.all([
      query(
        `SELECT id, application_id, document_type, file_path, file_name, mime_type, file_size, status, remarks, created_at
         FROM documents
         WHERE application_id = ANY($1::bigint[]) AND claim_id IS NULL AND deleted_at IS NULL
         ORDER BY id ASC`,
        [appIds]
      ),
      query(
        `SELECT q.id, q.application_id, q.message, q.created_at, u.name AS sender_name, u.role AS sender_role
         FROM queries q
         JOIN users u ON u.id = q.sender_user_id
         WHERE q.application_id = ANY($1::bigint[])
         ORDER BY q.created_at ASC`,
        [appIds]
      ),
      query(
        `SELECT th.id, th.application_id, th.event, th.from_status, th.to_status, th.remarks, th.created_at,
                u.name AS actor_name
         FROM tracking_history th
         LEFT JOIN users u ON u.id = th.user_id
         WHERE th.application_id = ANY($1::bigint[])
         ORDER BY th.created_at ASC`,
        [appIds]
      ),
    ]);

    const docsByApp = new Map();
    for (const d of docsRes.rows) {
      if (!docsByApp.has(d.application_id)) docsByApp.set(d.application_id, []);
      docsByApp.get(d.application_id).push(d);
    }

    const queriesByApp = new Map();
    for (const q of queriesRes.rows) {
      if (!queriesByApp.has(q.application_id)) queriesByApp.set(q.application_id, []);
      queriesByApp.get(q.application_id).push(q);
    }

    const trackByApp = new Map();
    for (const t of trackRes.rows) {
      if (!trackByApp.has(t.application_id)) trackByApp.set(t.application_id, []);
      trackByApp.get(t.application_id).push(t);
    }

    const applications = appsRes.rows.map((a) => ({
      ...a,
      payable_amount: Number(a.premium_amount || 0) + Number(a.tax_fee_amount || 0),
      documents: filterDocumentsForCategory(docsByApp.get(a.id), a.category_name),
      queries: queriesByApp.get(a.id) || [],
      timeline: trackByApp.get(a.id) || [],
    }));

    return NextResponse.json({ applications });
  } catch (err) {
    console.error("agent/applications GET error:", err);
    return NextResponse.json({ message: "Failed to load applications." }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    const agent = await getApiUser(["agent"]);
    if (!agent) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const parsed = parseWithSchema(agentApplicationDecisionSchema, await req.json());
    if (!parsed.success) {
      return NextResponse.json({ message: parsed.message }, { status: 400 });
    }
    const { applicationId, action, message, reason } = parsed.data;

    const appRes = await query(
      `SELECT a.id, a.status, a.payment_id, p.commission_rate, cat.name AS category_name
       FROM applications a
       JOIN policies p ON p.id = a.policy_id
       JOIN categories cat ON cat.id = p.category_id
       WHERE a.id = $1 AND a.agent_id = $2
       LIMIT 1`,
      [Number(applicationId), agent.id]
    );
    const app = appRes.rows[0];
    if (!app) {
      return NextResponse.json({ message: "Application not found." }, { status: 404 });
    }

    if (["approved", "rejected"].includes(app.status)) {
      return NextResponse.json(
        { message: `Application is already ${app.status} and cannot be modified.` },
        { status: 400 }
      );
    }

    if (action === "approve") {
      const docsRes = await query(
        `SELECT id, document_type, status
         FROM documents
         WHERE application_id = $1 AND claim_id IS NULL AND deleted_at IS NULL`,
        [app.id]
      );
      const relevantDocs = filterDocumentsForCategory(docsRes.rows, app.category_name);
      if (relevantDocs.length === 0) {
        return NextResponse.json(
          { message: "At least one uploaded document must be verified before approving." },
          { status: 400 }
        );
      }
      const unverified = relevantDocs.filter((d) => d.status !== "approved");
      if (unverified.length > 0) {
        return NextResponse.json(
          { message: "All uploaded documents must be verified before approving this application." },
          { status: 400 }
        );
      }

      const settingRes = await query(`SELECT id FROM settings ORDER BY id DESC LIMIT 1`);
      const settingId = settingRes.rows[0]?.id;
      if (!settingId) {
        return NextResponse.json({ message: "Platform settings not configured." }, { status: 500 });
      }
      const policyNumber = `PK-POL-${nanoid(8).toUpperCase()}`;

      await query(
        `UPDATE applications
         SET status = 'approved',
             policy_number = $1,
             approved_at = NOW(),
             valid_from = CURRENT_DATE,
             commission_rate = $2,
             setting_id = $3,
             updated_by = $4,
             updated_at = NOW()
         WHERE id = $5`,
        [policyNumber, Number(app.commission_rate || 10), settingId, agent.id, app.id]
      );

      await logEvent({
        userId: agent.id,
        role: "agent",
        category: "application",
        event: "application_approved",
        entityType: "applications",
        entityId: app.id,
        applicationId: app.id,
        fromStatus: app.status,
        toStatus: "approved",
        remarks: `Approved & issued policy ${policyNumber}`,
      });

      return NextResponse.json({ ok: true, policyNumber });
    }

    if (action === "query") {
      const msg = String(message || "").trim();
      if (!msg) {
        return NextResponse.json({ message: "Query message is required." }, { status: 400 });
      }
      await withTransaction(async (client) => {
        await client.query(
          `INSERT INTO queries (application_id, sender_user_id, message, created_by)
           VALUES ($1, $2, $3, $2)`,
          [app.id, agent.id, msg]
        );
        await client.query(
          `UPDATE applications SET status = 'query', updated_by = $1, updated_at = NOW() WHERE id = $2`,
          [agent.id, app.id]
        );
      });

      await logEvent({
        userId: agent.id,
        role: "agent",
        category: "query",
        event: "query_raised",
        entityType: "applications",
        entityId: app.id,
        applicationId: app.id,
        fromStatus: app.status,
        toStatus: "query",
        remarks: `Agent raised query: ${msg}`,
      });

      return NextResponse.json({ ok: true });
    }

    if (action === "reject") {
      const rejectReason = String(reason || "").trim();
      if (!rejectReason) {
        return NextResponse.json({ message: "Rejection reason is required." }, { status: 400 });
      }

      await query(
        `UPDATE applications
         SET status = 'rejected', reject_reason = $1, updated_by = $2, updated_at = NOW()
         WHERE id = $3`,
        [rejectReason, agent.id, app.id]
      );

      await logEvent({
        userId: agent.id,
        role: "agent",
        category: "application",
        event: "application_rejected",
        entityType: "applications",
        entityId: app.id,
        applicationId: app.id,
        fromStatus: app.status,
        toStatus: "rejected",
        remarks: `Rejected: ${rejectReason}`,
      });

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ message: "Invalid action." }, { status: 400 });
  } catch (err) {
    console.error("agent/applications PATCH error:", err);
    return NextResponse.json({ message: "Failed to update application." }, { status: 500 });
  }
}
