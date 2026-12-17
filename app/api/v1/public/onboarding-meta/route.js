import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET() {
  try {
    const [companiesRes, settingsRes] = await Promise.all([
      query(
        `SELECT id, name, insurance_types
         FROM companies
         WHERE is_active = true AND deleted_at IS NULL
         ORDER BY id ASC`
      ),
      query(`SELECT registration_fee FROM settings ORDER BY id DESC LIMIT 1`),
    ]);

    return NextResponse.json({
      companies: companiesRes.rows,
      registrationFee: Number(settingsRes.rows[0]?.registration_fee ?? 2000),
    });
  } catch (err) {
    console.error("onboarding-meta error:", err);
    return NextResponse.json({ message: "Failed to load onboarding data" }, { status: 500 });
  }
}
