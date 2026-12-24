import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { query, withTransaction } from "@/lib/db";
import { getApiUser } from "@/lib/auth";
import { logEvent } from "@/lib/tracking";
import { filterDocumentsForCategory } from "@/lib/documents";
import {
  customerApplicationPaySchema,
  customerApplicationReplySchema,
} from "@/lib/validators/application";
import { positiveIdSchema } from "@/lib/validators/customer";
import { parseWithSchema } from "@/lib/validators/parse";

export async function GET() {
  try {
    const customer = await getApiUser(["customer"]);
    if (!customer) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const appsRes = await query(
      `SELECT
         a.id, a.status, a.form_data, a.sum_insured, a.premium_amount, a.tax_fee_amount,
         a.term_months, a.payment_frequency, a.policy_number, a.reject_reason,
         a.approved_at, a.valid_from, a.created_at, a.updated_at, a.payment_id,
         p.name AS policy_name, p.uin AS policy_uin,
         c.name AS company_name, cat.name AS category_name,
         ag.name AS agent_name, ag.mobile AS agent_mobile,
         pay.status AS payment_status, pay.gateway_order_id, pay.gateway_txn_id
       FROM applications a
       JOIN policies p ON p.id = a.policy_id
       JOIN companies c ON c.id = p.company_id
       JOIN categories cat ON cat.id = p.category_id
       JOIN users ag ON ag.id = a.agent_id
       LEFT JOIN payments pay ON pay.id = a.payment_id
       WHERE a.customer_id = $1 AND a.deleted_at IS NULL
       ORDER BY a.updated_at DESC, a.id DESC`,
      [customer.id]
    );

    const appIds = appsRes.rows.map((r) => r.id);
    if (appIds.length === 0) {
      return NextResponse.json({ applications: [] });
    }

    const [docsRes, queriesRes, trackRes] = await Promise.all([
      query(
        `SELECT id, application_id, document_type, file_path, file_name, mime_type, file_size, status, remarks, created_at
         FROM documents
         WHERE application_id = ANY($1::bigint[]) AND deleted_at IS NULL
         ORDER BY id ASC`,
        [appIds]
      ),
      query(
        `SELECT q.id, q.application_id, q.sender_user_id, q.message, q.created_at,
                u.name AS sender_name, u.role AS sender_role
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
    console.error("customer/applications GET error:", err);
    return NextResponse.json({ message: "Failed to load applications." }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const customer = await getApiUser(["customer"]);
    if (!customer) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { action, applicationId } = body;

    if (!applicationId) {
      return NextResponse.json({ message: "applicationId is required." }, { status: 400 });
    }

    const appRes = await query(
      `SELECT id, customer_id, status, premium_amount, tax_fee_amount, shared_link_id
       FROM applications
       WHERE id = $1 AND customer_id = $2
       LIMIT 1`,
      [Number(applicationId), customer.id]
    );
    const app = appRes.rows[0];
    if (!app) {
      return NextResponse.json({ message: "Application not found." }, { status: 404 });
    }

    if (action === "pay") {
      const parsedPay = parseWithSchema(customerApplicationPaySchema, body);
      if (!parsedPay.success) {
        return NextResponse.json({ message: parsedPay.message }, { status: 400 });
      }
      const { outcome, method } = parsedPay.data;
      const amount = Number(app.premium_amount || 0) + Number(app.tax_fee_amount || 0);
      const orderId = `PAY-${nanoid(8).toUpperCase()}`;
      const txnId = outcome === "success" ? `TXN-${nanoid(10).toUpperCase()}` : null;

      const result = await withTransaction(async (client) => {
        const payIns = await client.query(
          `INSERT INTO payments (
             payer_user_id, application_id, payment_type, amount, status,
             gateway_order_id, gateway_txn_id, created_by, updated_by
           ) VALUES ($1, $2, 'policy_premium', $3, $4, $5, $6, $1, $1)
           RETURNING id, status, gateway_order_id, gateway_txn_id`,
          [customer.id, app.id, amount, outcome, orderId, txnId]
        );
        const payRow = payIns.rows[0];

        if (outcome === "success") {
          await client.query(
            `UPDATE applications
             SET payment_id = $1, status = 'pending', updated_by = $2, updated_at = NOW()
             WHERE id = $3`,
            [payRow.id, customer.id, app.id]
          );
          if (app.shared_link_id) {
            await client.query(
              `UPDATE shared_links
               SET expires_at = LEAST(expires_at, NOW()), updated_at = NOW()
               WHERE id = $1`,
              [app.shared_link_id]
            );
          }
        }
        return payRow;
      });

      if (outcome === "success") {
        await logEvent({
          userId: customer.id,
          role: "customer",
          category: "payment",
          event: "payment_success",
          entityType: "payments",
          entityId: result.id,
          applicationId: app.id,
          fromStatus: app.status,
          toStatus: "pending",
          remarks: `Paid ₹${amount.toLocaleString("en-IN")} via ${method} (${result.gateway_order_id}). Sent for agent review.`,
        });
        return NextResponse.json({ ok: true, payment: result });
      } else {
        await logEvent({
          userId: customer.id,
          role: "customer",
          category: "payment",
          event: "payment_failed",
          entityType: "payments",
          entityId: result.id,
          applicationId: app.id,
          remarks: `Payment attempt failed via ${method}.`,
        });
        return NextResponse.json(
          { message: "Simulated payment failed. Please retry.", payment: result },
          { status: 400 }
        );
      }
    }

    if (action === "reply_query") {
      if (app.status !== "query") {
        return NextResponse.json(
          { message: "This application is not currently awaiting a query reply." },
          { status: 400 }
        );
      }
      const parsedReply = parseWithSchema(customerApplicationReplySchema, body);
      if (!parsedReply.success) {
        return NextResponse.json({ message: parsedReply.message }, { status: 400 });
      }
      const { message: msg, documentIds } = parsedReply.data;
      const queryMessage =
        msg || `Uploaded ${documentIds.length} supporting document(s) in response to advisor query.`;

      await withTransaction(async (client) => {
        await client.query(
          `INSERT INTO queries (application_id, sender_user_id, message, created_by)
           VALUES ($1, $2, $3, $2)`,
          [app.id, customer.id, queryMessage]
        );
        if (documentIds.length > 0) {
          await client.query(
            `UPDATE documents
             SET application_id = $1, status = 'pending', updated_at = NOW(), updated_by = $2
             WHERE id = ANY($3::bigint[]) AND owner_user_id = $2 AND deleted_at IS NULL`,
            [app.id, customer.id, documentIds]
          );
        }
        await client.query(
          `UPDATE applications SET status = 'pending', updated_by = $1, updated_at = NOW() WHERE id = $2`,
          [customer.id, app.id]
        );
      });
      await logEvent({
        userId: customer.id,
        role: "customer",
        category: "query",
        event: "query_replied",
        entityType: "applications",
        entityId: app.id,
        applicationId: app.id,
        fromStatus: "query",
        toStatus: "pending",
        remarks:
          documentIds.length > 0
            ? `Customer replied (${documentIds.length} document(s) attached): ${queryMessage}`
            : `Customer replied: ${queryMessage}`,
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ message: "Unsupported action." }, { status: 400 });
  } catch (err) {
    console.error("customer/applications POST error:", err);
    return NextResponse.json({ message: "Failed to process request." }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const customer = await getApiUser(["customer"]);
    if (!customer) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const { searchParams } = new URL(req.url);
    const parsedId = parseWithSchema(positiveIdSchema, searchParams.get("applicationId"));
    if (!parsedId.success) {
      return NextResponse.json({ message: "applicationId is required." }, { status: 400 });
    }
    const applicationId = parsedId.data;

    const removed = await withTransaction(async (client) => {
      const res = await client.query(
        `UPDATE applications
         SET deleted_at = NOW(), updated_by = $2, updated_at = NOW()
         WHERE id = $1 AND customer_id = $2 AND status = 'draft' AND payment_id IS NULL AND deleted_at IS NULL
         RETURNING id`,
        [applicationId, customer.id]
      );
      if (res.rows.length === 0) return null;

      await client.query(
        `UPDATE documents
         SET deleted_at = NOW(), deleted_by = $2, updated_at = NOW()
         WHERE application_id = $1 AND owner_user_id = $2 AND deleted_at IS NULL`,
        [applicationId, customer.id]
      );
      return res.rows[0];
    });

    if (!removed) {
      return NextResponse.json(
        { message: "Only unpaid draft applications can be removed." },
        { status: 400 }
      );
    }

    await logEvent({
      userId: customer.id,
      role: "customer",
      category: "application",
      event: "application_draft_removed",
      entityType: "applications",
      entityId: applicationId,
      applicationId,
      fromStatus: "draft",
      remarks: `Draft application APP-${applicationId} removed by customer.`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("customer/applications DELETE error:", err);
    return NextResponse.json({ message: "Failed to remove draft." }, { status: 500 });
  }
}
