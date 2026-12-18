import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";

export async function GET() {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const [res, catRes] = await Promise.all([
      query(`
      SELECT
        c.id,
        c.name,
        c.short_code,
        c.irdai_reg_no,
        c.insurance_types,
        c.verification_status,
        c.deactivation_reason,
        c.is_active,
        c.contact,
        c.details,
        c.created_at,
        COALESCE(
          (SELECT COUNT(*)::int FROM policies p WHERE p.company_id = c.id AND p.deleted_at IS NULL),
          0
        ) AS policies_count,
        COALESCE(
          (SELECT COUNT(*)::int FROM agent_companies ac WHERE ac.company_id = c.id AND ac.deleted_at IS NULL),
          0
        ) AS agents_count
      FROM companies c
      WHERE c.deleted_at IS NULL
      ORDER BY c.id ASC
    `),
      query(`SELECT id, name FROM categories WHERE is_active = true AND deleted_at IS NULL ORDER BY id ASC`),
    ]);

    return NextResponse.json({ companies: res.rows, categories: catRes.rows });
  } catch (err) {
    console.error("admin/companies GET error:", err);
    return NextResponse.json({ message: "Failed to load companies" }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const {
      name,
      short_code,
      irdai_reg_no,
      insurance_types = [],
      verification_status = "verified",
      is_active = true,
      contact = {},
      details = {},
    } = await req.json();

    if (!name || !irdai_reg_no) {
      return NextResponse.json(
        { message: "Company name and IRDAI registration number are required." },
        { status: 400 }
      );
    }

    const active = verification_status === "verified" ? Boolean(is_active) : false;

    const res = await query(
      `INSERT INTO companies (
        name, short_code, irdai_reg_no, insurance_types,
        verification_status, is_active, contact, details, created_by, updated_by
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$9)
      RETURNING *`,
      [
        String(name).trim(),
        short_code ? String(short_code).trim() : null,
        String(irdai_reg_no).trim(),
        JSON.stringify(Array.isArray(insurance_types) ? insurance_types : []),
        verification_status,
        active,
        JSON.stringify(contact || {}),
        JSON.stringify(details || {}),
        admin.id,
      ]
    );

    return NextResponse.json({ company: res.rows[0] }, { status: 201 });
  } catch (err) {
    console.error("admin/companies POST error:", err);
    return NextResponse.json({ message: "Failed to create company" }, { status: 500 });
  }
}
