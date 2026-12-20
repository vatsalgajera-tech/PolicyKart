import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";

export async function GET() {
  try {
    const agent = await getApiUser(["agent"]);
    if (!agent) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const [commRes, settingRes] = await Promise.all([
      query(
        `SELECT
           vc.application_id, vc.policy_number, vc.premium_amount, vc.commission_rate,
           vc.approved_at, vc.commission_paid_at,
           vc.gross_commission, vc.platform_charge, vc.gst_amount, vc.tds_amount, vc.net_commission,
           cu.name AS customer_name, cu.mobile AS customer_mobile,
           p.name AS policy_name, c.name AS company_name, cat.name AS category_name,
           s.platform_charge_rate, s.gst_rate, s.tds_rate
         FROM v_application_commissions vc
         JOIN applications a ON a.id = vc.application_id
         JOIN users cu ON cu.id = vc.customer_id
         JOIN policies p ON p.id = vc.policy_id
         JOIN companies c ON c.id = p.company_id
         JOIN categories cat ON cat.id = p.category_id
         JOIN settings s ON s.id = a.setting_id
         WHERE vc.agent_id = $1 AND a.deleted_at IS NULL
         ORDER BY vc.approved_at DESC, vc.application_id DESC`,
        [agent.id]
      ),
      query(
        `SELECT platform_charge_rate, gst_rate, tds_rate, registration_fee
         FROM settings ORDER BY id DESC LIMIT 1`
      ),
    ]);

    return NextResponse.json({
      commissions: commRes.rows,
      currentRates: settingRes.rows[0] || {
        platform_charge_rate: 10,
        gst_rate: 18,
        tds_rate: 5,
      },
    });
  } catch (err) {
    console.error("agent/earnings GET error:", err);
    return NextResponse.json({ message: "Failed to load earnings." }, { status: 500 });
  }
}
