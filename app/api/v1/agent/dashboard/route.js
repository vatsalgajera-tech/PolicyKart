import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";

export async function GET(req) {
  try {
    const agent = await getApiUser(["agent"]);
    if (!agent) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const { searchParams } = new URL(req.url);
    const range = searchParams.get("range") || "all";

    let dateFilter = "";
    if (range === "7d") dateFilter = "AND created_at >= NOW() - INTERVAL '7 days'";
    else if (range === "30d") dateFilter = "AND created_at >= NOW() - INTERVAL '30 days'";
    else if (range === "90d") dateFilter = "AND created_at >= NOW() - INTERVAL '90 days'";

    const [
      custRes,
      appStatsRes,
      claimsRes,
      linksRes,
      commRes,
      catRes,
      needsActionRes,
      unopenedRes,
    ] = await Promise.all([
      query(
        `SELECT COUNT(*)::int AS cnt FROM customer_insure_require
         WHERE agent_user_id = $1 AND deleted_at IS NULL ${dateFilter}`,
        [agent.id]
      ),
      query(
        `SELECT
           COUNT(*)::int AS total_apps,
           COUNT(*) FILTER (WHERE status IN ('submitted', 'pending'))::int AS pending_apps,
           COUNT(*) FILTER (WHERE status = 'approved')::int AS approved_apps,
           COALESCE(SUM(premium_amount + COALESCE(tax_fee_amount, 0)) FILTER (WHERE status = 'approved'), 0)::numeric AS payments_received
         FROM applications
         WHERE agent_id = $1 ${dateFilter}`,
        [agent.id]
      ),
      query(
        `SELECT COUNT(*)::int AS cnt
         FROM claims cl
         JOIN applications a ON a.id = cl.application_id
         WHERE a.agent_id = $1`,
        [agent.id]
      ),
      query(
        `SELECT COUNT(*)::int AS cnt FROM shared_links WHERE agent_id = $1 ${dateFilter}`,
        [agent.id]
      ),
      query(
        `SELECT COALESCE(SUM(net_commission), 0)::numeric AS net_earnings
         FROM v_application_commissions
         WHERE agent_id = $1`,
        [agent.id]
      ),
      query(
        `SELECT cat.name AS category_name, COUNT(*)::int AS cnt
         FROM applications a
         JOIN policies p ON p.id = a.policy_id
         JOIN categories cat ON cat.id = p.category_id
         WHERE a.agent_id = $1
         GROUP BY cat.name`,
        [agent.id]
      ),
      query(
        `SELECT a.id, a.premium_amount, a.tax_fee_amount, a.status,
                u.name AS customer_name, cat.name AS category_name
         FROM applications a
         JOIN users u ON u.id = a.customer_id
         JOIN policies p ON p.id = a.policy_id
         JOIN categories cat ON cat.id = p.category_id
         WHERE a.agent_id = $1 AND a.status IN ('submitted', 'pending')
         ORDER BY a.id DESC LIMIT 6`,
        [agent.id]
      ),
      query(
        `SELECT sl.id, sl.token, sl.created_at, u.name AS customer_name
         FROM shared_links sl
         JOIN users u ON u.id = sl.customer_id
         WHERE sl.agent_id = $1 AND sl.opened_at IS NULL
         ORDER BY sl.id DESC LIMIT 6`,
        [agent.id]
      ),
    ]);

    const appStats = appStatsRes.rows[0] || {};
    return NextResponse.json({
      stats: {
        customers: custRes.rows[0]?.cnt || 0,
        pendingReview: appStats.pending_apps || 0,
        approvedPolicies: appStats.approved_apps || 0,
        totalApplications: appStats.total_apps || 0,
        paymentsReceived: Number(appStats.payments_received || 0),
        claims: claimsRes.rows[0]?.cnt || 0,
        linksSent: linksRes.rows[0]?.cnt || 0,
        netEarnings: Number(commRes.rows[0]?.net_earnings || 0),
      },
      appsByCategory: catRes.rows,
      needsAction: needsActionRes.rows,
      unopenedLinks: unopenedRes.rows,
    });
  } catch (err) {
    console.error("agent/dashboard GET error:", err);
    return NextResponse.json({ message: "Failed to load dashboard" }, { status: 500 });
  }
}
