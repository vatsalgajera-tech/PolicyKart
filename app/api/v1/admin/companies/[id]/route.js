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

    if (body.verification_status !== undefined) {
      fields.push(`verification_status = $${idx++}`);
      values.push(body.verification_status);
      if (body.verification_status !== "verified") {
        fields.push(`is_active = false`);
      }
    }
    if (body.is_active !== undefined) {
      fields.push(`is_active = $${idx++}`);
      values.push(Boolean(body.is_active));
    }
    if (body.deactivation_reason !== undefined) {
      fields.push(`deactivation_reason = $${idx++}`);
      values.push(body.deactivation_reason || null);
    }

    if (fields.length === 0) {
      return NextResponse.json({ message: "No fields to update" }, { status: 400 });
    }

    fields.push(`updated_by = $${idx++}`, `updated_at = NOW()`);
    values.push(admin.id, id);

    await query(
      `UPDATE companies SET ${fields.join(", ")} WHERE id = $${idx} AND deleted_at IS NULL`,
      values
    );

    if (body.is_active === false) {
      await query(
        `UPDATE policies SET status = 'disabled', updated_by = $1, updated_at = NOW() WHERE company_id = $2`,
        [admin.id, id]
      );
    } else if (body.is_active === true) {
      await query(
        `UPDATE policies SET status = 'active', updated_by = $1, updated_at = NOW() WHERE company_id = $2`,
        [admin.id, id]
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("admin/companies/[id] PATCH error:", err);
    return NextResponse.json({ message: "Failed to update company" }, { status: 500 });
  }
}

export async function DELETE(_req, context) {
  try {
    const { id } = await context.params;
    const countRes = await query(
      `SELECT COUNT(*)::int AS cnt FROM policies WHERE company_id = $1 AND deleted_at IS NULL`,
      [id]
    );
    if (countRes.rows[0]?.cnt > 0) {
      return NextResponse.json(
        { message: "Companies with linked policies cannot be deleted." },
        { status: 400 }
      );
    }

    await query(`DELETE FROM companies WHERE id = $1`, [id]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("admin/companies/[id] DELETE error:", err);
    return NextResponse.json({ message: "Failed to delete company" }, { status: 500 });
  }
}
