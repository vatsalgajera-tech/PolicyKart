import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export async function PATCH(req, context) {
  try {
    const admin = await requireRole("admin");
    const { id } = await context.params;
    const body = await req.json();

    const fields = [];
    const values = [];
    let idx = 1;

    if (body.name !== undefined) {
      fields.push(`name = $${idx++}`);
      values.push(String(body.name).trim());
    }
    if (body.description !== undefined) {
      fields.push(`description = $${idx++}`);
      values.push(body.description ? String(body.description).trim() : null);
    }
    if (body.is_active !== undefined) {
      fields.push(`is_active = $${idx++}`);
      values.push(Boolean(body.is_active));
    }

    if (fields.length === 0) {
      return NextResponse.json({ message: "No fields to update" }, { status: 400 });
    }

    fields.push(`updated_by = $${idx++}`, `updated_at = NOW()`);
    values.push(admin.id, id);

    await query(
      `UPDATE categories SET ${fields.join(", ")} WHERE id = $${idx} AND deleted_at IS NULL`,
      values
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("admin/categories/[id] PATCH error:", err);
    return NextResponse.json({ message: "Failed to update category" }, { status: 500 });
  }
}

export async function DELETE(_req, context) {
  try {
    const admin = await requireRole("admin");
    const { id } = await context.params;

    const countRes = await query(
      `SELECT COUNT(*)::int AS cnt FROM policies WHERE category_id = $1 AND deleted_at IS NULL`,
      [id]
    );
    if (countRes.rows[0]?.cnt > 0) {
      return NextResponse.json(
        { message: "Categories used by policies cannot be deleted." },
        { status: 400 }
      );
    }

    await query(`DELETE FROM categories WHERE id = $1`, [id]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("admin/categories/[id] DELETE error:", err);
    return NextResponse.json({ message: "Failed to delete category" }, { status: 500 });
  }
}
