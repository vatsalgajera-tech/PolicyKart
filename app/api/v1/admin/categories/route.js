import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";
import { createCategorySchema } from "@/lib/validators/catalog";
import { parseWithSchema } from "@/lib/validators/parse";

export async function GET() {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const res = await query(`
      SELECT
        c.id,
        c.name,
        c.description,
        c.is_active,
        COUNT(p.id)::int AS policies_count
      FROM categories c
      LEFT JOIN policies p
        ON p.category_id = c.id AND p.deleted_at IS NULL
      WHERE c.deleted_at IS NULL
      GROUP BY c.id
      ORDER BY c.id ASC
    `);
    return NextResponse.json({ categories: res.rows });
  } catch (err) {
    console.error("admin/categories GET error:", err);
    return NextResponse.json({ message: "Failed to load categories" }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const parsed = parseWithSchema(createCategorySchema, await req.json());
    if (!parsed.success) {
      return NextResponse.json({ message: parsed.message }, { status: 400 });
    }
    const { name, description, is_active } = parsed.data;

    const res = await query(
      `INSERT INTO categories (name, description, is_active, created_by, updated_by)
       VALUES ($1, $2, $3, $4, $4)
       RETURNING id, name, description, is_active`,
      [String(name).trim(), description ? String(description).trim() : null, Boolean(is_active), admin.id]
    );

    return NextResponse.json({ category: res.rows[0] }, { status: 201 });
  } catch (err) {
    console.error("admin/categories POST error:", err);
    return NextResponse.json({ message: "Failed to create category" }, { status: 500 });
  }
}
