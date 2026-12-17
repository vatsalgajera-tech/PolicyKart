import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { withTransaction } from "@/lib/db";

export async function POST(req) {
  try {
    const formData = await req.formData();
    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const mobile = String(formData.get("mobile") || "").trim();
    const licenseNo = String(formData.get("licenseNo") || "").trim();
    const agencyName = String(formData.get("agencyName") || "").trim();
    const address = String(formData.get("address") || "").trim();
    const password = String(formData.get("password") || "");
    const kycFile = formData.get("kycFile");
    const companiesRaw = String(formData.get("companies") || "[]");

    let companies = [];
    try {
      companies = JSON.parse(companiesRaw);
    } catch {
      companies = [];
    }

    if (!name || !email || !mobile || !licenseNo || !address || !password) {
      return NextResponse.json({ message: "All required fields must be filled." }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const kycFileName = kycFile && typeof kycFile === "object" && kycFile.name
      ? kycFile.name
      : "KYC_Document.pdf";

    const result = await withTransaction(async (client) => {
      const existing = await client.query(
        `SELECT id FROM users WHERE email = $1 OR mobile = $2 LIMIT 1`,
        [email, mobile]
      );
      if (existing.rows.length > 0) {
        throw new Error("DUPLICATE_USER");
      }

      const settingsRes = await client.query(
        `SELECT registration_fee FROM settings ORDER BY id DESC LIMIT 1`
      );
      const regFee = Number(settingsRes.rows[0]?.registration_fee ?? 1500);

      const userRes = await client.query(
        `INSERT INTO users (
          role, name, email, mobile, password_hash, license_no, agent_status, basic_details
        ) VALUES ('agent', $1, $2, $3, $4, $5, 'pending', $6)
        RETURNING id, user_code`,
        [
          name,
          email,
          mobile,
          passwordHash,
          licenseNo,
          JSON.stringify({ agencyName: agencyName || null, address }),
        ]
      );
      const agent = userRes.rows[0];

      for (const item of companies) {
        if (!item?.companyId) continue;
        await client.query(
          `INSERT INTO agent_companies (agent_id, company_id, agent_code, status, created_by, updated_by)
           VALUES ($1, $2, $3, 'pending', $1, $1)
           ON CONFLICT DO NOTHING`,
          [agent.id, item.companyId, item.agentCode || `AGT-${agent.id}`]
        );
      }

      await client.query(
        `INSERT INTO documents (owner_user_id, document_type, file_path, status, created_by, updated_by)
         VALUES ($1, 'kyc_license', $2, 'pending', $1, $1)`,
        [agent.id, kycFileName]
      );

      await client.query(
        `INSERT INTO payments (
          payer_user_id, application_id, payment_type, amount, status, gateway_order_id, created_by, updated_by
        ) VALUES ($1, NULL, 'registration_fee', $2, 'success', $3, $1, $1)`,
        [agent.id, regFee, `REG-${agent.id}-${Date.now()}`]
      );

      return { id: agent.id, userCode: agent.user_code, regFee };
    });

    return NextResponse.json({
      message: "Agent onboarding submitted for Admin verification.",
      agent: result,
    });
  } catch (err) {
    if (err.message === "DUPLICATE_USER") {
      return NextResponse.json(
        { message: "An account with this email or mobile already exists." },
        { status: 409 }
      );
    }
    console.error("register error:", err);
    return NextResponse.json({ message: "Registration failed. Please try again." }, { status: 500 });
  }
}
