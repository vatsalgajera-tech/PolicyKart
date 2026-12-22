import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";
import { updateCategorySchema } from "@/lib/validators/catalog";
import { positiveIdSchema } from "@/lib/validators/customer";
import { parseWithSchema } from "@/lib/validators/parse";

export async function PATCH(req, context) {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const { id } = await context.params;
    const parsedId = parseWithSchema(positiveIdSchema, id);
    if (!parsedId.success) {
      return NextResponse.json({ message: parsedId.message }, { status: 400 });
    }
    const categoryId = parsedId.data;

    const parsedBody = parseWithSchema(updateCategorySchema, await req.json());
    if (!parsedBody.success) {
      return NextResponse.json({ message: parsedBody.message }, { status: 400 });
    }
    const body = parsedBody.data;

    const fields = [];
    const values = [];
    let idx = 1;

    if (body.name !== undefined) {
      fields.push(`name = $${idx++}`);
      values.push(body.name);
    }
    if (body.description !== undefined) {
      fields.push(`description = $${idx++}`);
      values.push(body.description || null);
    }
    if (body.is_active !== undefined) {
      fields.push(`is_active = $${idx++}`);
      values.push(body.is_active);
    }

    fields.push(`updated_by = $${idx++}`, `updated_at = NOW()`);
    values.push(admin.id, categoryId);

    await query(
      `UPDATE categories SET ${fields.join(", ")} WHERE id = $${idx} AND deleted_at IS NULL`,
      values
    );

    if (body.is_active === false) {
      await query(
        `UPDATE policies SET status = 'disabled', updated_by = $1, updated_at = NOW() WHERE category_id = $2`,
        [admin.id, categoryId]
      );
    } else if (body.is_active === true) {
      await query(
        `UPDATE policies p
         SET status = 'active', updated_by = $1, updated_at = NOW()
         FROM companies c
         WHERE p.company_id = c.id AND p.category_id = $2 AND c.is_active = true`,
        [admin.id, categoryId]
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("admin/categories/[id] PATCH error:", err);
    return NextResponse.json({ message: "Failed to update category" }, { status: 500 });
  }
}

export async function DELETE(_req, context) {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const { id } = await context.params;
    const parsedId = parseWithSchema(positiveIdSchema, id);
    if (!parsedId.success) {
      return NextResponse.json({ message: parsedId.message }, { status: 400 });
    }
    const categoryId = parsedId.data;

    const countRes = await query(
      `SELECT COUNT(*)::int AS cnt FROM policies WHERE category_id = $1 AND deleted_at IS NULL`,
      [categoryId]
    );
    if (countRes.rows[0]?.cnt > 0) {
      return NextResponse.json(
        { message: "Categories used by policies cannot be deleted." },
        { status: 400 }
      );
    }

    await query(`DELETE FROM categories WHERE id = $1`, [categoryId]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("admin/categories/[id] DELETE error:", err);
    return NextResponse.json({ message: "Failed to delete category" }, { status: 500 });
  }
}
