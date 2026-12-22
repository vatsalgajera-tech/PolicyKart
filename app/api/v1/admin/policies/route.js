import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";
import { createPolicySchema } from "@/lib/validators/catalog";
import { parseWithSchema } from "@/lib/validators/parse";

export async function GET() {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const [policiesRes, companiesRes, categoriesRes] = await Promise.all([
      query(`
        SELECT
          p.*,
          c.name AS company_name,
          c.short_code AS company_code,
          c.is_active AS company_active,
          cat.name AS category_name
        FROM policies p
        JOIN companies c ON c.id = p.company_id
        JOIN categories cat ON cat.id = p.category_id
        WHERE p.deleted_at IS NULL
        ORDER BY p.id DESC
      `),
      query(`SELECT id, name, short_code FROM companies WHERE is_active = true AND deleted_at IS NULL ORDER BY id ASC`),
      query(`SELECT id, name FROM categories WHERE is_active = true AND deleted_at IS NULL ORDER BY id ASC`),
    ]);

    return NextResponse.json({
      policies: policiesRes.rows,
      companies: companiesRes.rows,
      categories: categoriesRes.rows,
    });
  } catch (err) {
    console.error("admin/policies GET error:", err);
    return NextResponse.json({ message: "Failed to load policies" }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const parsed = parseWithSchema(createPolicySchema, await req.json());
    if (!parsed.success) {
      return NextResponse.json({ message: parsed.message }, { status: 400 });
    }
    const b = parsed.data;

    const compCheck = await query(
      `SELECT is_active FROM companies WHERE id = $1 AND deleted_at IS NULL LIMIT 1`,
      [Number(b.company_id)]
    );
    if (!compCheck.rows[0]?.is_active) {
      return NextResponse.json(
        { message: "Cannot add a policy for a deactivated company." },
        { status: 400 }
      );
    }

    const catCheck = await query(
      `SELECT is_active FROM categories WHERE id = $1 AND deleted_at IS NULL LIMIT 1`,
      [Number(b.category_id)]
    );
    if (!catCheck.rows[0]?.is_active) {
      return NextResponse.json(
        { message: "Cannot add a policy for an inactive category." },
        { status: 400 }
      );
    }

    const res = await query(
      `INSERT INTO policies (
        company_id, category_id, uin, name, coverage, premium, term_months,
        free_look_days, benefits, exclusions, terms, commission_rate,
        eligibility_rules, product_details, brochure_path, status, created_by, updated_by
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'active',$16,$16)
      RETURNING *`,
      [
        Number(b.company_id),
        Number(b.category_id),
        String(b.uin).trim(),
        String(b.name).trim(),
        Number(b.coverage ?? 0),
        Number(b.premium ?? 0),
        Number(b.term_months ?? 12),
        Number(b.free_look_days ?? 15),
        b.benefits || "Comprehensive coverage.",
        b.exclusions || "Standard exclusions apply.",
        b.terms || "Subject to IRDAI standard terms.",
        Number(b.commission_rate ?? 0),
        JSON.stringify(b.eligibility_rules || {}),
        JSON.stringify(b.product_details || {}),
        b.brochure_path || `/brochures/${String(b.uin).trim()}.pdf`,
        admin.id,
      ]
    );

    return NextResponse.json({ policy: res.rows[0] }, { status: 201 });
  } catch (err) {
    console.error("admin/policies POST error:", err);
    return NextResponse.json({ message: "Failed to create policy" }, { status: 500 });
  }
}
