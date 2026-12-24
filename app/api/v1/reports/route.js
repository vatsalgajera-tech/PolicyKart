import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isDocumentAllowedForCategory } from "@/lib/documents";

function filterReportDocs(rows) {
  return rows.filter((d) => {
    if (!d.application_id || d.claim_id || !d.category_name) return true;
    return isDocumentAllowedForCategory(d, d.category_name);
  });
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    if (user.role === "admin") {
      const [
        agentsRes,
        companiesRes,
        policiesRes,
        customersRes,
        appsRes,
        paymentsRes,
        claimsRes,
        commRes,
        docsRes,
      ] = await Promise.all([
        query(
          `SELECT user_code, name, email, mobile, license_no, agent_status, created_at
           FROM users WHERE role = 'agent' AND deleted_at IS NULL ORDER BY id DESC`
        ),
        query(
          `SELECT short_code, name, irdai_reg_no, verification_status, is_active, created_at
           FROM companies WHERE deleted_at IS NULL ORDER BY id DESC`
        ),
        query(
          `SELECT p.uin, p.name, c.name AS company, cat.name AS category, p.coverage, p.premium, p.term_months, p.commission_rate, p.status
           FROM policies p
           JOIN companies c ON c.id = p.company_id
           JOIN categories cat ON cat.id = p.category_id
           WHERE p.deleted_at IS NULL ORDER BY p.id DESC`
        ),
        query(
          `SELECT user_code, name, email, mobile, created_at
           FROM users WHERE role = 'customer' AND deleted_at IS NULL ORDER BY id DESC`
        ),
        query(
          `SELECT a.id AS app_id, cu.name AS customer, ag.name AS agent, p.name AS policy,
                  a.sum_insured, (a.premium_amount + a.tax_fee_amount) AS payable, a.status, a.policy_number, a.updated_at
           FROM applications a
           JOIN users cu ON cu.id = a.customer_id
           JOIN users ag ON ag.id = a.agent_id
           JOIN policies p ON p.id = a.policy_id
           ORDER BY a.id DESC`
        ),
        query(
          `SELECT pay.id, pay.gateway_order_id AS receipt_no, pay.gateway_txn_id AS txn_id, pay.payment_type,
                  u.name AS payer_name, COALESCE(ag.name, 'Platform') AS agent_name,
                  pay.amount, pay.status, pay.created_at
           FROM payments pay
           JOIN users u ON u.id = pay.payer_user_id
           LEFT JOIN applications a ON a.id = pay.application_id
           LEFT JOIN users ag ON ag.id = a.agent_id
           ORDER BY pay.id DESC`
        ),
        query(
          `SELECT cl.id AS claim_id, a.policy_number, cu.name AS customer, cl.claim_type,
                  cl.claim_amount, cl.approved_amount, cl.status, cl.incident_date
           FROM claims cl
           JOIN applications a ON a.id = cl.application_id
           JOIN users cu ON cu.id = a.customer_id
           ORDER BY cl.id DESC`
        ),
        query(
          `SELECT vc.application_id, vc.policy_number, ag.name AS agent, cu.name AS customer,
                  vc.premium_amount, vc.commission_rate, vc.gross_commission, vc.platform_charge, vc.gst_amount, vc.tds_amount, vc.net_commission
           FROM v_application_commissions vc
           JOIN users ag ON ag.id = vc.agent_id
           JOIN users cu ON cu.id = vc.customer_id
           ORDER BY vc.application_id DESC`
        ),
        query(
          `SELECT d.id, d.document_type, d.file_name, d.mime_type, d.file_size, d.file_path, d.status, d.created_at,
                  u.name AS owner_name, d.application_id, d.claim_id, (d.file_data IS NOT NULL) AS has_binary,
                  cat.name AS category_name
           FROM documents d
           JOIN users u ON u.id = d.owner_user_id
           LEFT JOIN applications a ON a.id = d.application_id
           LEFT JOIN policies p ON p.id = a.policy_id
           LEFT JOIN categories cat ON cat.id = p.category_id
           WHERE d.deleted_at IS NULL
           ORDER BY d.id DESC`
        ),
      ]);

      return NextResponse.json({
        role: "admin",
        reports: [
          { key: "agents", title: "Agents Data", description: "All registered agents, license numbers, verification status & fees.", rows: agentsRes.rows },
          { key: "companies", title: "Companies Data", description: "Insurance partner companies, short codes, types & contact details.", rows: companiesRes.rows },
          { key: "policies", title: "Policies Catalogue", description: "All policies, coverage, premiums, terms, commission & eligibility.", rows: policiesRes.rows },
          { key: "customers", title: "Customers Data", description: "All customers across agents, demographics & contact records.", rows: customersRes.rows },
          { key: "applications", title: "Applications Data", description: "Submitted & draft applications, payable totals, status & policy numbers.", rows: appsRes.rows },
          { key: "payments", title: "Payments Data", description: "Premiums & agent registration fees with gateway transaction IDs.", rows: paymentsRes.rows },
          { key: "claims", title: "Claims Data", description: "All customer claims, claimed vs approved amounts & status.", rows: claimsRes.rows },
          { key: "commissions", title: "Revenue & Commissions", description: "Gross commission, platform charge, GST, TDS & net agent earnings.", rows: commRes.rows },
        ],
        receipts: paymentsRes.rows.filter((p) => p.status === "success"),
        documents: filterReportDocs(docsRes.rows),
      });
    }

    if (user.role === "agent") {
      const [customersRes, appsRes, linksRes, commRes, claimsRes, paymentsRes, docsRes] =
        await Promise.all([
          query(
            `SELECT u.user_code, u.name, u.email, u.mobile, cir.requirements->>'age' AS age,
                    cir.requirements->>'income' AS income, cir.requirements->'types' AS required_types
             FROM customer_insure_require cir
             JOIN users u ON u.id = cir.customer_user_id
             WHERE cir.agent_user_id = $1 AND cir.deleted_at IS NULL AND u.deleted_at IS NULL
             ORDER BY u.name ASC`,
            [user.id]
          ),
          query(
            `SELECT a.id AS app_id, cu.name AS customer, p.name AS policy, a.sum_insured,
                    (a.premium_amount + a.tax_fee_amount) AS payable, a.status, a.policy_number, a.updated_at
             FROM applications a
             JOIN users cu ON cu.id = a.customer_id
             JOIN policies p ON p.id = a.policy_id
             WHERE a.agent_id = $1
             ORDER BY a.id DESC`,
            [user.id]
          ),
          query(
            `SELECT sl.token, cu.name AS customer, sl.expires_at, sl.opened_at, sl.created_at
             FROM shared_links sl
             JOIN users cu ON cu.id = sl.customer_id
             WHERE sl.agent_id = $1
             ORDER BY sl.id DESC`,
            [user.id]
          ),
          query(
            `SELECT vc.application_id, vc.policy_number, cu.name AS customer,
                    vc.premium_amount, vc.commission_rate, vc.gross_commission, vc.platform_charge, vc.gst_amount, vc.tds_amount, vc.net_commission
             FROM v_application_commissions vc
             JOIN users cu ON cu.id = vc.customer_id
             WHERE vc.agent_id = $1
             ORDER BY vc.application_id DESC`,
            [user.id]
          ),
          query(
            `SELECT cl.id AS claim_id, a.policy_number, cu.name AS customer, cl.claim_type,
                    cl.claim_amount, cl.approved_amount, cl.status, cl.incident_date
             FROM claims cl
             JOIN applications a ON a.id = cl.application_id
             JOIN users cu ON cu.id = a.customer_id
             WHERE a.agent_id = $1
             ORDER BY cl.id DESC`,
            [user.id]
          ),
          query(
            `SELECT pay.id, pay.gateway_order_id AS receipt_no, pay.gateway_txn_id AS txn_id, pay.payment_type,
                    u.name AS payer_name, $2::text AS agent_name,
                    pay.amount, pay.status, pay.created_at
             FROM payments pay
             JOIN users u ON u.id = pay.payer_user_id
             LEFT JOIN applications a ON a.id = pay.application_id
             WHERE (a.agent_id = $1 OR (pay.payer_user_id = $1 AND pay.payment_type = 'registration_fee'))
             ORDER BY pay.id DESC`,
            [user.id, user.name]
          ),
          query(
            `SELECT d.id, d.document_type, d.file_name, d.mime_type, d.file_size, d.file_path, d.status, d.created_at,
                    cu.name AS owner_name, d.application_id, d.claim_id, (d.file_data IS NOT NULL) AS has_binary,
                    cat.name AS category_name
             FROM documents d
             JOIN applications a ON a.id = d.application_id
             JOIN policies p ON p.id = a.policy_id
             JOIN categories cat ON cat.id = p.category_id
             JOIN users cu ON cu.id = d.owner_user_id
             WHERE a.agent_id = $1 AND d.deleted_at IS NULL
             ORDER BY d.id DESC`,
            [user.id]
          ),
        ]);

      return NextResponse.json({
        role: "agent",
        reports: [
          { key: "customers", title: "My Customers", description: "Referred customers, demographics, income & required insurance types.", rows: customersRes.rows },
          { key: "applications", title: "My Applications", description: "Customer proposals, status, policy numbers & payable amounts.", rows: appsRes.rows },
          { key: "links", title: "Shareable Links", description: "Generated customer policy links, open tracking & expiry dates.", rows: linksRes.rows },
          { key: "commissions", title: "My Commissions", description: "Gross commission, platform deductions & net earnings per policy.", rows: commRes.rows },
          { key: "claims", title: "Customer Claims", description: "Claims filed under your referred policies & settlement status.", rows: claimsRes.rows },
          { key: "payments", title: "Payments Data", description: "Customer premium payments & registration fee transactions.", rows: paymentsRes.rows },
        ],
        receipts: paymentsRes.rows.filter((p) => p.status === "success"),
        documents: filterReportDocs(docsRes.rows),
      });
    }

    // Customer role
    const [appsRes, activeRes, paymentsRes, claimsRes, docsRes, certsRes] = await Promise.all([
      query(
        `SELECT a.id AS app_id, p.name AS policy, c.name AS company, ag.name AS agent,
                a.sum_insured, (a.premium_amount + a.tax_fee_amount) AS payable, a.status, a.policy_number, a.updated_at
         FROM applications a
         JOIN policies p ON p.id = a.policy_id
         JOIN companies c ON c.id = p.company_id
         JOIN users ag ON ag.id = a.agent_id
         WHERE a.customer_id = $1
         ORDER BY a.id DESC`,
        [user.id]
      ),
      query(
        `SELECT a.policy_number, p.name AS policy, c.name AS company, a.sum_insured,
                a.premium_amount, a.valid_from, a.approved_at
         FROM applications a
         JOIN policies p ON p.id = a.policy_id
         JOIN companies c ON c.id = p.company_id
         WHERE a.customer_id = $1 AND a.status = 'approved'
         ORDER BY a.approved_at DESC`,
        [user.id]
      ),
      query(
        `SELECT pay.id, pay.gateway_order_id AS receipt_no, pay.gateway_txn_id AS txn_id, pay.payment_type,
                $2::text AS payer_name, COALESCE(ag.name, 'Advisor') AS agent_name,
                pay.amount, pay.status, pay.created_at
         FROM payments pay
         LEFT JOIN applications a ON a.id = pay.application_id
         LEFT JOIN users ag ON ag.id = a.agent_id
         WHERE pay.payer_user_id = $1
         ORDER BY pay.id DESC`,
        [user.id, user.name]
      ),
      query(
        `SELECT cl.id AS claim_id, a.policy_number, cl.claim_type, cl.claim_amount, cl.approved_amount, cl.status, cl.incident_date
         FROM claims cl
         JOIN applications a ON a.id = cl.application_id
         WHERE a.customer_id = $1
         ORDER BY cl.id DESC`,
        [user.id]
      ),
      query(
        `SELECT d.id, d.document_type, d.file_name, d.mime_type, d.file_size, d.file_path, d.status, d.created_at,
                $2::text AS owner_name, d.application_id, d.claim_id, (d.file_data IS NOT NULL) AS has_binary,
                cat.name AS category_name
         FROM documents d
         LEFT JOIN applications a ON a.id = d.application_id
         LEFT JOIN policies p ON p.id = a.policy_id
         LEFT JOIN categories cat ON cat.id = p.category_id
         WHERE d.owner_user_id = $1 AND d.deleted_at IS NULL
         ORDER BY d.id DESC`,
        [user.id, user.name]
      ),
      query(
        `SELECT a.id AS application_id, a.policy_number, a.status, a.valid_from, a.approved_at,
                a.term_months, a.sum_insured, a.premium_amount, a.tax_fee_amount, a.form_data,
                p.name AS policy_name, p.uin AS policy_uin, cat.name AS category_name,
                ag.name AS agent_name, cu.name AS customer_name, cu.user_code AS customer_code
         FROM applications a
         JOIN policies p ON p.id = a.policy_id
         JOIN categories cat ON cat.id = p.category_id
         JOIN users ag ON ag.id = a.agent_id
         JOIN users cu ON cu.id = a.customer_id
         WHERE a.customer_id = $1
         ORDER BY a.id DESC`,
        [user.id]
      ),
    ]);

    return NextResponse.json({
      role: "customer",
      reports: [
        { key: "active_policies", title: "My Policies", description: "Active & expired policies owned across all agents.", rows: activeRes.rows },
        { key: "applications", title: "My Applications", description: "Submitted & draft applications with status & policy numbers.", rows: appsRes.rows },
        { key: "payments", title: "My Payments", description: "Premium payment history, methods & receipt numbers.", rows: paymentsRes.rows },
        { key: "claims", title: "My Claims", description: "Submitted claims, claimed vs approved amounts & status.", rows: claimsRes.rows },
      ],
      certificates: certsRes.rows,
      receipts: paymentsRes.rows.filter((p) => p.status === "success"),
      documents: filterReportDocs(docsRes.rows),
    });
  } catch (err) {
    console.error("reports GET error:", err);
    return NextResponse.json({ message: "Failed to load reports." }, { status: 500 });
  }
}
