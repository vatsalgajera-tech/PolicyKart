import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";

export async function GET(req) {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const { searchParams } = new URL(req.url);
    const range = searchParams.get("range") || "all";

    let dateFilter = "";
    if (range === "7d") dateFilter = "AND created_at >= NOW() - INTERVAL '7 days'";
    else if (range === "30d") dateFilter = "AND created_at >= NOW() - INTERVAL '30 days'";
    else if (range === "90d") dateFilter = "AND created_at >= NOW() - INTERVAL '90 days'";

    const [
      agentsRes,
      custRes,
      appsRes,
      claimsRes,
      payRes,
      commRes,
      statusRes,
      pendingAgentsRes,
      topAgentsRes,
    ] = await Promise.all([
      query(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE agent_status = 'pending')::int AS pending
         FROM users WHERE role = 'agent' AND deleted_at IS NULL ${dateFilter}`
      ),
      query(
        `SELECT COUNT(*)::int AS total FROM users WHERE role = 'customer' AND deleted_at IS NULL ${dateFilter}`
      ),
      query(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE status IN ('submitted', 'pending'))::int AS pending
         FROM applications WHERE 1=1 ${dateFilter}`
      ),
      query(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE status IN ('submitted', 'under_review', 'pending'))::int AS open_cnt
         FROM claims WHERE 1=1 ${dateFilter}`
      ),
      query(
        `SELECT
           COALESCE(SUM(amount) FILTER (WHERE payment_type = 'policy_premium' AND status = 'success'), 0)::numeric AS premium_collected,
           COALESCE(SUM(amount) FILTER (WHERE payment_type = 'registration_fee' AND status = 'success'), 0)::numeric AS reg_fees
         FROM payments WHERE 1=1 ${dateFilter}`
      ),
      query(
        `SELECT
           COALESCE(SUM(platform_charge), 0)::numeric AS platform_charges,
           COALESCE(SUM(net_commission), 0)::numeric AS agent_commissions
         FROM v_application_commissions`
      ),
      query(`SELECT status, COUNT(*)::int AS cnt FROM applications WHERE deleted_at IS NULL GROUP BY status`),
      query(
        `SELECT u.id, u.name, u.email,
                (SELECT COUNT(*)::int FROM agent_companies ac WHERE ac.agent_id = u.id AND ac.deleted_at IS NULL) AS companies_count,
                (SELECT p.status FROM payments p WHERE p.payer_user_id = u.id AND p.payment_type = 'registration_fee' ORDER BY p.id DESC LIMIT 1) AS reg_fee_status
         FROM users u
         WHERE u.role = 'agent' AND u.agent_status = 'pending' AND u.deleted_at IS NULL
         ORDER BY u.id DESC LIMIT 5`
      ),
      query(
        `SELECT u.id, u.name, u.agent_status, u.basic_details,
                COUNT(a.id) FILTER (WHERE a.status = 'approved')::int AS policies_sold,
                COALESCE(SUM(a.premium_amount) FILTER (WHERE a.status = 'approved'), 0)::numeric AS premium_collected
         FROM users u
         LEFT JOIN applications a ON a.agent_id = u.id
         WHERE u.role = 'agent' AND u.agent_status = 'approved' AND u.deleted_at IS NULL
         GROUP BY u.id
         ORDER BY premium_collected DESC, u.id ASC
         LIMIT 7`
      ),
    ]);

    const regFees = Number(payRes.rows[0]?.reg_fees || 0);
    const platformCharges = Number(commRes.rows[0]?.platform_charges || 0);

    return NextResponse.json({
      stats: {
        agents: agentsRes.rows[0]?.total || 0,
        pendingAgents: agentsRes.rows[0]?.pending || 0,
        customers: custRes.rows[0]?.total || 0,
        applications: appsRes.rows[0]?.total || 0,
        pendingApps: appsRes.rows[0]?.pending || 0,
        claims: claimsRes.rows[0]?.total || 0,
        openClaims: claimsRes.rows[0]?.open_cnt || 0,
        premiumCollected: Number(payRes.rows[0]?.premium_collected || 0),
        platformRevenue: regFees + platformCharges,
        registrationFees: regFees,
        platformCharges,
        agentCommissions: Number(commRes.rows[0]?.agent_commissions || 0),
      },
      appsByStatus: statusRes.rows,
      pendingAgents: pendingAgentsRes.rows,
      topAgents: topAgentsRes.rows,
    });
  } catch (err) {
    console.error("admin/dashboard GET error:", err);
    return NextResponse.json({ message: "Failed to load admin dashboard" }, { status: 500 });
  }
}
