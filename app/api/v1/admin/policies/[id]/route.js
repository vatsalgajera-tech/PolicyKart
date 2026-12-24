import { NextResponse } from "next/server";
import { query, withTransaction } from "@/lib/db";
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
       WHERE id = $16 AND deleted_at IS NULL`,
      [
        b.company_id,
        b.category_id,
        String(b.uin).trim(),
        String(b.name).trim(),
        b.coverage,
        b.premium,
        b.term_months,
        b.free_look_days,
        b.benefits?.trim() || "Comprehensive coverage.",
        b.exclusions?.trim() || "Standard exclusions apply.",
        b.terms?.trim() || "Subject to IRDAI standard terms.",
        b.commission_rate,
        JSON.stringify(b.eligibility_rules || {}),
        JSON.stringify(b.product_details || {}),
        admin.id,
        policyId,
      ]
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err?.code === "23505") {
      return NextResponse.json(
        { message: "A policy with this IRDAI UIN already exists." },
        { status: 409 }
      );
    }
    if (err?.code === "22001" || err?.code === "23514") {
      return NextResponse.json(
        { message: "Invalid policy field length or numeric value." },
        { status: 400 }
      );
    }
    console.error("admin/policies/[id] PATCH error:", err);
    return NextResponse.json({ message: "Failed to update policy" }, { status: 500 });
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
    const policyId = parsedId.data;

    const existingRes = await query(
      `SELECT id, uin FROM policies WHERE id = $1 AND deleted_at IS NULL LIMIT 1`,
      [policyId]
    );
    const existing = existingRes.rows[0];
    if (!existing) {
      return NextResponse.json({ message: "Policy not found." }, { status: 404 });
    }

    await withTransaction(async (client) => {
      const refRes = await client.query(
        `SELECT (
           EXISTS (SELECT 1 FROM applications WHERE policy_id = $1)
           OR EXISTS (SELECT 1 FROM shared_link_policies WHERE policy_id = $1)
         ) AS has_refs`,
        [policyId]
      );

      if (refRes.rows[0]?.has_refs) {
        const suffix = `__DEL_${policyId}`;
        const archivedUin = `${String(existing.uin).slice(0, Math.max(0, 64 - suffix.length))}${suffix}`;
        await client.query(
          `UPDATE policies
           SET status = 'disabled',
               uin = $1,
               deleted_at = NOW(),
               deleted_by = $2,
               updated_by = $2,
               updated_at = NOW()
           WHERE id = $3`,
          [archivedUin, admin.id, policyId]
        );
      } else {
        await client.query(`DELETE FROM policies WHERE id = $1`, [policyId]);
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("admin/policies/[id] DELETE error:", err);
    return NextResponse.json({ message: "Failed to delete policy" }, { status: 500 });
  }
}
