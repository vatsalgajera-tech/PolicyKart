import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";

export async function GET() {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const res = await query(
      `SELECT
         pay.id, pay.payment_type, pay.amount, pay.status,
         pay.gateway_order_id, pay.gateway_txn_id, pay.created_at,
         u.name AS payer_name, u.mobile AS payer_mobile, u.role AS payer_role,
         a.id AS application_id, a.policy_number,
         p.name AS policy_name, ag.name AS agent_name
       FROM payments pay
       JOIN users u ON u.id = pay.payer_user_id
       LEFT JOIN applications a ON a.id = pay.application_id
       LEFT JOIN policies p ON p.id = a.policy_id
       LEFT JOIN users ag ON ag.id = a.agent_id
       ORDER BY pay.id DESC`
    );

    return NextResponse.json({ payments: res.rows });
  } catch (err) {
    console.error("admin/payments GET error:", err);
    return NextResponse.json({ message: "Failed to load payments." }, { status: 500 });
  }
}
