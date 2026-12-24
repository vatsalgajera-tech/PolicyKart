import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";
import { filterPlatformInsuranceTypes } from "@/lib/eligibility";
import { createCompanySchema } from "@/lib/validators/catalog";
import { parseWithSchema } from "@/lib/validators/parse";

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
    const parsed = parseWithSchema(createCompanySchema, await req.json());
    if (!parsed.success) {
      return NextResponse.json({ message: parsed.message }, { status: 400 });
    }
    const {
      name,
      short_code,
      irdai_reg_no,
      insurance_types,
      verification_status,
      is_active,
      contact,
      details,
    } = parsed.data;

    const active = verification_status === "verified" ? Boolean(is_active) : false;

    const catRes = await query(
      `SELECT name FROM categories WHERE is_active = true AND deleted_at IS NULL`
    );
    const validTypes = filterPlatformInsuranceTypes(insurance_types, catRes.rows);
    if (validTypes.length === 0) {
      return NextResponse.json(
        { message: "Select at least one active platform insurance category." },
        { status: 400 }
      );
    }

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
        JSON.stringify(validTypes),
        verification_status,
        active,
        JSON.stringify(contact || {}),
        JSON.stringify(details || {}),
        admin.id,
      ]
    );

    return NextResponse.json({ company: res.rows[0] }, { status: 201 });
  } catch (err) {
    if (err?.code === "23505") {
      return NextResponse.json(
        { message: "A company with this short code or IRDAI registration number already exists." },
        { status: 409 }
      );
    }
    console.error("admin/companies POST error:", err);
    return NextResponse.json({ message: "Failed to create company" }, { status: 500 });
  }
}
