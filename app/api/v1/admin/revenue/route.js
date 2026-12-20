import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";

export async function GET() {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const [commRes, regFeeRes] = await Promise.all([
      query(`
        SELECT
          v.application_id,
          v.policy_number,
          v.premium_amount,
          v.commission_rate,
          v.gross_commission,
          v.platform_charge,
          v.gst_amount,
          v.tds_amount,
          v.net_commission,
          (v.premium_amount - v.gross_commission) AS company_payable,
          v.approved_at,
          v.commission_paid_at,
          ag.name AS agent_name,
          c.name AS company_name,
          p.name AS policy_name
        FROM v_application_commissions v
        JOIN users ag ON ag.id = v.agent_id
        JOIN policies p ON p.id = v.policy_id
        JOIN companies c ON c.id = p.company_id
        ORDER BY v.approved_at DESC NULLS LAST
      `),
      query(`
        SELECT
          p.id,
          p.amount,
          p.gateway_order_id,
          p.created_at,
          u.name AS agent_name,
          u.email AS agent_email
        FROM payments p
        JOIN users u ON u.id = p.payer_user_id
        WHERE p.payment_type = 'registration_fee' AND p.status = 'success'
        ORDER BY p.id DESC
      `),
    ]);

    const commissions = commRes.rows;
    const regPayments = regFeeRes.rows;

    const totalGrossCommission = commissions.reduce((s, r) => s + Number(r.gross_commission || 0), 0);
    const totalRegFees = regPayments.reduce((s, r) => s + Number(r.amount || 0), 0);
    const totalPlatformCharges = commissions.reduce((s, r) => s + Number(r.platform_charge || 0), 0);
    const totalGst = commissions.reduce((s, r) => s + Number(r.gst_amount || 0), 0);
    const totalTds = commissions.reduce((s, r) => s + Number(r.tds_amount || 0), 0);
    const totalAgentNet = commissions.reduce((s, r) => s + Number(r.net_commission || 0), 0);
    const totalCompanyPayable = commissions.reduce((s, r) => s + Number(r.company_payable || 0), 0);

    return NextResponse.json({
      summary: {
        totalGrossCommission,
        totalRegFees,
        totalPlatformCharges,
        totalPlatformRevenue: totalRegFees + totalPlatformCharges,
        totalGst,
        totalTds,
        totalAgentNet,
        totalCompanyPayable,
      },
      commissions,
      regPayments,
    });
  } catch (err) {
    console.error("admin/revenue GET error:", err);
    return NextResponse.json({ message: "Failed to load revenue data" }, { status: 500 });
  }
}
