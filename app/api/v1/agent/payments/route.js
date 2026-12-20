import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";

export async function GET() {
  try {
    const agent = await getApiUser(["agent"]);
    if (!agent) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const res = await query(
      `SELECT
         pay.id, pay.payment_type, pay.amount, pay.status,
         pay.gateway_order_id, pay.gateway_txn_id, pay.created_at,
         u.name AS payer_name, u.mobile AS payer_mobile,
         a.id AS application_id, a.policy_number,
         p.name AS policy_name, c.name AS company_name
       FROM payments pay
       JOIN users u ON u.id = pay.payer_user_id
       LEFT JOIN applications a ON a.id = pay.application_id
       LEFT JOIN policies p ON p.id = a.policy_id
       LEFT JOIN companies c ON c.id = p.company_id
       WHERE (a.agent_id = $1 OR (pay.payer_user_id = $1 AND pay.payment_type = 'registration_fee'))
       ORDER BY pay.id DESC`,
      [agent.id]
    );

    return NextResponse.json({ payments: res.rows, agentName: agent.name });
  } catch (err) {
    console.error("agent/payments GET error:", err);
    return NextResponse.json({ message: "Failed to load payments." }, { status: 500 });
  }
}
