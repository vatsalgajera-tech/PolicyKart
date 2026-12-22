import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";
import { updatePolicySchema } from "@/lib/validators/catalog";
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
    const policyId = parsedId.data;

    const parsedBody = parseWithSchema(updatePolicySchema, await req.json());
    if (!parsedBody.success) {
      return NextResponse.json({ message: parsedBody.message }, { status: 400 });
    }
    const b = parsedBody.data;

    if (b.status !== undefined && Object.keys(b).length === 1) {
      if (b.status === "active") {
        const compRes = await query(
          `SELECT c.is_active AS company_active, cat.is_active AS category_active
           FROM policies p
           JOIN companies c ON c.id = p.company_id
           JOIN categories cat ON cat.id = p.category_id
           WHERE p.id = $1 LIMIT 1`,
          [policyId]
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
        [b.status, admin.id, policyId]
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
        b.company_id,
        b.category_id,
        b.uin,
        b.name,
        b.coverage,
        b.premium,
        b.term_months,
        b.free_look_days,
        b.benefits,
        b.exclusions,
        b.terms,
        b.commission_rate,
        JSON.stringify(b.eligibility_rules),
        JSON.stringify(b.product_details),
        admin.id,
        policyId,
      ]
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("admin/policies/[id] PATCH error:", err);
    return NextResponse.json({ message: "Failed to update policy" }, { status: 500 });
  }
}
