import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { query, withTransaction } from "@/lib/db";
import { logEvent } from "@/lib/tracking";
import { setAuthCookie, signToken } from "@/lib/auth";
import {
  buildApplicationFormData,
  filterDocumentsForCategory,
  getRequiredDocumentsForCategories,
} from "@/lib/documents";
import { linkSetPasswordSchema, linkSignInSchema } from "@/lib/validators/auth";
import { saveProposalDraftSchema } from "@/lib/validators/application";
import { parseWithSchema } from "@/lib/validators/parse";

export async function GET(_req, { params }) {
  try {
    const { token } = await params;
    if (!token) {
      return NextResponse.json({ message: "Invalid link token." }, { status: 400 });
    }

    const linkRes = await query(
      `SELECT
         sl.id, sl.token, sl.message, sl.expires_at, sl.opened_at, sl.created_at,
         sl.agent_id, sl.customer_id,
         cu.name AS customer_name, cu.mobile AS customer_mobile, cu.email AS customer_email,
         cu.user_code AS customer_code, cu.basic_details AS customer_basic_details,
         (cu.password_hash IS NOT NULL) AS customer_has_password,
         cir.requirements AS customer_requirements,
         ag.name AS agent_name, ag.mobile AS agent_mobile, ag.email AS agent_email,
         ag.user_code AS agent_code, ag.basic_details AS agent_basic_details
       FROM shared_links sl
       JOIN users cu ON cu.id = sl.customer_id
       JOIN users ag ON ag.id = sl.agent_id
       LEFT JOIN customer_insure_require cir
         ON cir.agent_user_id = sl.agent_id AND cir.customer_user_id = sl.customer_id AND cir.deleted_at IS NULL
       WHERE sl.token = $1
         AND sl.deleted_at IS NULL
         AND cu.deleted_at IS NULL
       LIMIT 1`,
      [token]
    );

    const row = linkRes.rows[0];
    if (!row) {
      return NextResponse.json({ message: "Policy link not found." }, { status: 404 });
    }

    const isExpired = new Date(row.expires_at) <= new Date();

    if (!isExpired && !row.opened_at) {
      await query(
        `UPDATE shared_links SET opened_at = NOW(), updated_at = NOW() WHERE id = $1 AND opened_at IS NULL`,
        [row.id]
      );
      row.opened_at = new Date().toISOString();
      await logEvent({
        userId: row.customer_id,
        role: "customer",
        category: "share_link",
        event: "link_opened",
        entityType: "shared_links",
        entityId: row.id,
        details: { token },
      });
    }

    const polRes = await query(
      `SELECT
         p.id, p.uin, p.name, p.coverage, p.premium, p.term_months, p.free_look_days,
         p.benefits, p.exclusions, p.terms, p.eligibility_rules, p.product_details, p.brochure_path,
         c.id AS company_id, c.name AS company_name, c.short_code AS company_code, c.details AS company_details,
         cat.name AS category_name
       FROM shared_link_policies slp
       JOIN policies p ON p.id = slp.policy_id
       JOIN companies c ON c.id = p.company_id
       JOIN categories cat ON cat.id = p.category_id
       WHERE slp.shared_link_id = $1
         AND p.status = 'active' AND p.deleted_at IS NULL
       ORDER BY p.id ASC`,
      [row.id]
    );

    return NextResponse.json({
      expired: isExpired,
      link: {
        id: row.id,
        token: row.token,
        message: row.message,
        expires_at: row.expires_at,
        opened_at: row.opened_at,
        created_at: row.created_at,
      },
      customer: {
        id: row.customer_id,
        name: row.customer_name,
        mobile: row.customer_mobile,
        email: row.customer_email,
        user_code: row.customer_code,
        basic_details: row.customer_basic_details || {},
        requirements: row.customer_requirements || {},
        has_password: row.customer_has_password,
      },
      agent: {
        id: row.agent_id,
        name: row.agent_name,
        mobile: row.agent_mobile,
        email: row.agent_email,
        user_code: row.agent_code,
        agency_name: row.agent_basic_details?.agencyName || row.agent_basic_details?.city || "",
      },
      policies: polRes.rows,
    });
  } catch (err) {
    console.error("public/link/[token] GET error:", err);
    return NextResponse.json({ message: "Failed to load policy link." }, { status: 500 });
  }
}

export async function POST(req, { params }) {
  try {
    const { token } = await params;
    const body = await req.json();
    const action = body.action || "save_draft";

    const linkRes = await query(
      `SELECT sl.id, sl.agent_id, sl.customer_id, sl.expires_at,
              u.id AS user_id, u.role, u.name, u.email, u.mobile, u.user_code, u.password_hash
       FROM shared_links sl
       JOIN users u ON u.id = sl.customer_id
       WHERE sl.token = $1
         AND sl.deleted_at IS NULL
         AND u.deleted_at IS NULL
       LIMIT 1`,
      [token]
    );
    const link = linkRes.rows[0];
    if (!link) {
      return NextResponse.json({ message: "Policy link not found." }, { status: 404 });
    }

    // Action 1: Set password for new customer and sign in (allowed right after Step 2 saves draft)
    if (action === "set_password") {
      const parsedPw = parseWithSchema(linkSetPasswordSchema, body);
      if (!parsedPw.success) {
        return NextResponse.json({ message: parsedPw.message }, { status: 400 });
      }
      const pw = parsedPw.data.password;
      const hash = await bcrypt.hash(pw, 10);
      await query(
        `UPDATE users SET password_hash = $1, updated_at = NOW(), updated_by = $2 WHERE id = $2`,
        [hash, link.customer_id]
      );
      const jwt = await signToken({ id: link.user_id, role: link.role, name: link.name });
      await setAuthCookie(jwt);
      return NextResponse.json({ ok: true, redirectTo: "/customer/applications" });
    }

    // Action 2: Sign in existing customer (allowed right after Step 2 saves draft)
    if (action === "sign_in") {
      const parsedLogin = parseWithSchema(linkSignInSchema, body);
      if (!parsedLogin.success) {
        return NextResponse.json({ message: parsedLogin.message }, { status: 400 });
      }
      const pw = parsedLogin.data.password;
      if (!link.password_hash) {
        return NextResponse.json({ message: "No password set yet. Please create a password." }, { status: 400 });
      }
      const valid = await bcrypt.compare(pw, link.password_hash);
      if (!valid) {
        return NextResponse.json({ message: "Invalid password. Please try again." }, { status: 401 });
      }
      const jwt = await signToken({ id: link.user_id, role: link.role, name: link.name });
      await setAuthCookie(jwt);
      return NextResponse.json({ ok: true, redirectTo: "/customer/applications" });
    }

    if (new Date(link.expires_at) <= new Date()) {
      return NextResponse.json({ message: "This policy link has expired or been revoked." }, { status: 410 });
    }

    // Action 3: Save Proposal as Draft (from Step 2)
    const parsedDraft = parseWithSchema(saveProposalDraftSchema, body);
    if (!parsedDraft.success) {
      return NextResponse.json({ message: parsedDraft.message }, { status: 400 });
    }
    const { policyIds, formData, documents, paymentFrequency, continueToStep3 } = parsedDraft.data;

    const validPolRes = await query(
      `SELECT p.id, p.name, p.coverage, p.premium, p.term_months, p.product_details, cat.name AS category_name
       FROM shared_link_policies slp
       JOIN policies p ON p.id = slp.policy_id
       JOIN categories cat ON cat.id = p.category_id
       WHERE slp.shared_link_id = $1 AND p.id = ANY($2::bigint[])`,
      [link.id, policyIds]
    );

    if (validPolRes.rows.length === 0) {
      return NextResponse.json({ message: "Selected policies are not valid for this link." }, { status: 400 });
    }

    if (continueToStep3) {
      const uploadedTypes = new Set(
        documents
          .filter((d) => d && (d.documentId || d.filePath) && d.documentType)
          .map((d) => String(d.documentType))
      );
      const requiredDocs = getRequiredDocumentsForCategories(
        validPolRes.rows.map((p) => p.category_name)
      );
      const missingDocs = requiredDocs.filter((doc) => !uploadedTypes.has(doc));
      if (missingDocs.length > 0) {
        return NextResponse.json(
          { message: `Please upload all mandatory documents: ${missingDocs.join(", ")}.` },
          { status: 400 }
        );
      }
    }

    const createdApps = await withTransaction(async (client) => {
      const apps = [];
      for (const p of validPolRes.rows) {
        const gstPercent = Number(p.product_details?.gstPercent ?? 18);
        const premiumAmt = Number(p.premium || 0);
        const taxFee = Math.round((premiumAmt * gstPercent) / 100);
        const appFormData = buildApplicationFormData(formData, p);
        const ins = await client.query(
          `INSERT INTO applications (
             customer_id, agent_id, policy_id, shared_link_id, status,
             form_data, sum_insured, premium_amount, tax_fee_amount, term_months,
             payment_frequency, consent_at, created_by, updated_by
           ) VALUES ($1, $2, $3, $4, 'draft', $5, $6, $7, $8, $9, $10, NOW(), $1, $1)
           RETURNING id, sum_insured, premium_amount, tax_fee_amount`,
          [
            link.customer_id,
            link.agent_id,
            p.id,
            link.id,
            JSON.stringify(appFormData),
            Number(p.coverage || 0),
            premiumAmt,
            taxFee,
            Number(p.term_months || 12),
            paymentFrequency,
          ]
        );
        const appRow = ins.rows[0];
        apps.push(appRow);

        const applicableDocs = filterDocumentsForCategory(documents, p.category_name);
        for (const doc of applicableDocs) {
          if (doc?.documentId) {
            const docId = Number(doc.documentId);
            const claimed = await client.query(
              `UPDATE documents
               SET application_id = $1, updated_at = NOW(), updated_by = $2
               WHERE id = $3 AND owner_user_id = $2 AND application_id IS NULL AND deleted_at IS NULL
               RETURNING id`,
              [appRow.id, link.customer_id, docId]
            );
            // If multiple policies of the same/overlapping category were selected, clone metadata+binary for additional apps
            if (claimed.rowCount === 0) {
              const cloned = await client.query(
                `INSERT INTO documents (
                   owner_user_id, application_id, document_type, file_path, file_name, mime_type, file_size, file_data,
                   status, created_by, updated_by
                 )
                 SELECT owner_user_id, $1, document_type, file_path, file_name, mime_type, file_size, file_data,
                        'pending', $2, $2
                 FROM documents
                 WHERE id = $3 AND owner_user_id = $2 AND application_id IS NOT NULL AND application_id <> $1 AND deleted_at IS NULL
                 RETURNING id`,
                [appRow.id, link.customer_id, docId]
              );
              const clonedId = cloned.rows[0]?.id;
              if (clonedId) {
                await client.query(
                  `UPDATE documents SET file_path = $1 WHERE id = $2`,
                  [`/api/v1/documents/${clonedId}`, clonedId]
                );
              }
            }
          } else if (doc?.filePath && doc?.documentType) {
            await client.query(
              `INSERT INTO documents (owner_user_id, application_id, document_type, file_path, status, created_by, updated_by)
               VALUES ($1, $2, $3, $4, 'pending', $1, $1)`,
              [link.customer_id, appRow.id, String(doc.documentType), String(doc.filePath)]
            );
          }
        }
      }
      // Mark link as used & revoked once proposal draft is saved
      await client.query(
        `UPDATE shared_links SET expires_at = NOW(), updated_at = NOW() WHERE id = $1`,
        [link.id]
      );

      return apps;
    });

    for (const a of createdApps) {
      await logEvent({
        userId: link.customer_id,
        role: "customer",
        category: "application",
        event: "application_saved_draft",
        entityType: "applications",
        entityId: a.id,
        applicationId: a.id,
        toStatus: "draft",
        remarks: "Application saved as Draft",
      });
    }

    return NextResponse.json(
      {
        ok: true,
        applicationIds: createdApps.map((a) => a.id),
        totalPayable: createdApps.reduce(
          (sum, a) => sum + Number(a.premium_amount || 0) + Number(a.tax_fee_amount || 0),
          0
        ),
        hasPassword: Boolean(link.password_hash),
        customerCode: link.user_code,
        customerEmail: link.email,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("public/link/[token] POST error:", err);
    return NextResponse.json({ message: "Failed to process proposal." }, { status: 500 });
  }
}
