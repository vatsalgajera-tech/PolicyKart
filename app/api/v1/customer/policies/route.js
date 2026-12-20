import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";

export async function GET() {
  try {
    const customer = await getApiUser(["customer"]);
    if (!customer) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const [activeRes, offersRes] = await Promise.all([
      query(
        `SELECT
           a.id AS application_id, a.policy_number, a.sum_insured, a.premium_amount, a.tax_fee_amount,
           a.term_months, a.payment_frequency, a.approved_at, a.valid_from,
           p.id AS policy_id, p.uin, p.name AS policy_name, p.free_look_days,
           p.benefits, p.exclusions, p.terms, p.eligibility_rules, p.product_details,
           c.name AS company_name, cat.name AS category_name,
           ag.name AS agent_name, ag.mobile AS agent_mobile,
           cu.user_code AS customer_code, cu.name AS customer_name,
           cl.id AS claim_id
         FROM applications a
         JOIN policies p ON p.id = a.policy_id
         JOIN companies c ON c.id = p.company_id
         JOIN categories cat ON cat.id = p.category_id
         JOIN users ag ON ag.id = a.agent_id
         JOIN users cu ON cu.id = a.customer_id
         LEFT JOIN LATERAL (
           SELECT id FROM claims WHERE application_id = a.id ORDER BY id DESC LIMIT 1
         ) cl ON true
         WHERE a.customer_id = $1 AND a.status = 'approved'
         ORDER BY a.approved_at DESC, a.id DESC`,
        [customer.id]
      ),
      query(
        `SELECT
           sl.id AS link_id, sl.token, sl.message, sl.expires_at,
           ag.name AS agent_name,
           p.id AS policy_id, p.name AS policy_name, p.coverage, p.premium, p.term_months,
           c.name AS company_name, cat.name AS category_name
         FROM shared_links sl
         JOIN users ag ON ag.id = sl.agent_id
         JOIN shared_link_policies slp ON slp.shared_link_id = sl.id
         JOIN policies p ON p.id = slp.policy_id
         JOIN companies c ON c.id = p.company_id
         JOIN categories cat ON cat.id = p.category_id
         WHERE sl.customer_id = $1
           AND sl.expires_at > NOW()
           AND p.status = 'active' AND p.deleted_at IS NULL
         ORDER BY sl.id DESC, p.id ASC`,
        [customer.id]
      ),
    ]);

    return NextResponse.json({
      activePolicies: activeRes.rows,
      recommendedOffers: offersRes.rows,
    });
  } catch (err) {
    console.error("customer/policies GET error:", err);
    return NextResponse.json({ message: "Failed to load policies." }, { status: 500 });
  }
}
