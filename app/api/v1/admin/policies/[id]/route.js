import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";

export async function PATCH(req, context) {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const { id } = await context.params;
    const b = await req.json();

    if (b.status !== undefined && Object.keys(b).length === 1) {
      if (b.status === "active") {
        const compRes = await query(
          `SELECT c.is_active AS company_active, cat.is_active AS category_active
           FROM policies p
           JOIN companies c ON c.id = p.company_id
           JOIN categories cat ON cat.id = p.category_id
           WHERE p.id = $1 LIMIT 1`,
          [id]
        );
        if (!compRes.rows[0]?.company_active) {
          return NextResponse.json(
            { message: "Cannot enable a policy of a deactivated company." },
            { status: 400 }
          );
        }
        if (!compRes.rows[0]?.category_active) {
          return NextResponse.json(
            { message: "Cannot enable a policy of an inactive category." },
            { status: 400 }
          );
        }
      }
      await query(
        `UPDATE policies SET status = $1, updated_by = $2, updated_at = NOW() WHERE id = $3`,
        [b.status, admin.id, id]
      );
      return NextResponse.json({ ok: true });
    }

    await query(
      `UPDATE policies
       SET company_id = $1, category_id = $2, uin = $3, name = $4,
           coverage = $5, premium = $6, term_months = $7, free_look_days = $8,
           benefits = $9, exclusions = $10, terms = $11, commission_rate = $12,
           eligibility_rules = $13, product_details = $14,
           updated_by = $15, updated_at = NOW()
       WHERE id = $16`,
      [
        Number(b.company_id),
        Number(b.category_id),
        String(b.uin).trim(),
        String(b.name).trim(),
        Number(b.coverage ?? 0),
        Number(b.premium ?? 0),
        Number(b.term_months ?? 12),
        Number(b.free_look_days ?? 15),
        b.benefits || "",
        b.exclusions || "",
        b.terms || "",
        Number(b.commission_rate ?? 0),
        JSON.stringify(b.eligibility_rules || {}),
        JSON.stringify(b.product_details || {}),
        admin.id,
        id,
      ]
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("admin/policies/[id] PATCH error:", err);
    return NextResponse.json({ message: "Failed to update policy" }, { status: 500 });
  }
}
