import { NextResponse } from "next/server";
import { query, withTransaction } from "@/lib/db";
import { getApiUser } from "@/lib/auth";
import { filterPlatformInsuranceTypes } from "@/lib/eligibility";
import { updateCompanySchema } from "@/lib/validators/catalog";
import { positiveIdSchema } from "@/lib/validators/customer";
import { parseWithSchema } from "@/lib/validators/parse";

export async function GET(_req, context) {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const { id } = await context.params;

    const [compRes, polRes, agRes] = await Promise.all([
      query(`SELECT * FROM companies WHERE id = $1 AND deleted_at IS NULL LIMIT 1`, [id]),
      query(
        `SELECT p.id, p.name, p.term_months, p.coverage, p.premium, p.commission_rate, p.status,
                cat.name AS category_name
         FROM policies p
         JOIN categories cat ON cat.id = p.category_id
         WHERE p.company_id = $1 AND p.deleted_at IS NULL
         ORDER BY p.id DESC`,
        [id]
      ),
      query(
        `SELECT u.id, u.name, u.email, u.mobile, u.agent_status, u.basic_details,
                ac.agent_code, ac.status AS company_status
         FROM agent_companies ac
         JOIN users u ON u.id = ac.agent_id
         WHERE ac.company_id = $1 AND ac.status = 'approved' AND ac.deleted_at IS NULL AND u.deleted_at IS NULL
         ORDER BY u.id DESC`,
        [id]
      ),
    ]);

    if (!compRes.rows[0]) {
      return NextResponse.json({ message: "Company not found" }, { status: 404 });
    }

    return NextResponse.json({
      company: compRes.rows[0],
      policies: polRes.rows,
      agents: agRes.rows,
    });
  } catch (err) {
    console.error("admin/companies/[id] GET error:", err);
    return NextResponse.json({ message: "Failed to load company details" }, { status: 500 });
  }
}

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
    const companyId = parsedId.data;

    const parsedBody = parseWithSchema(updateCompanySchema, await req.json());
    if (!parsedBody.success) {
      return NextResponse.json({ message: parsedBody.message }, { status: 400 });
    }
    const body = parsedBody.data;

    const existingRes = await query(
      `SELECT id, contact, details, verification_status, is_active
       FROM companies
       WHERE id = $1 AND deleted_at IS NULL
       LIMIT 1`,
      [companyId]
    );
    const existing = existingRes.rows[0];
    if (!existing) {
      return NextResponse.json({ message: "Company not found" }, { status: 404 });
    }

    const fields = [];
    const values = [];
    let idx = 1;

    if (body.name !== undefined) {
      fields.push(`name = $${idx++}`);
      values.push(body.name);
    }
    if (body.short_code !== undefined) {
      fields.push(`short_code = $${idx++}`);
      values.push(body.short_code || null);
    }
    if (body.irdai_reg_no !== undefined) {
      fields.push(`irdai_reg_no = $${idx++}`);
      values.push(body.irdai_reg_no);
    }
    if (body.insurance_types !== undefined) {
      const catRes = await query(
        `SELECT name FROM categories WHERE is_active = true AND deleted_at IS NULL`
      );
      const validTypes = filterPlatformInsuranceTypes(body.insurance_types, catRes.rows);
      if (validTypes.length === 0) {
        return NextResponse.json(
          { message: "Select at least one active platform insurance category." },
          { status: 400 }
        );
      }
      fields.push(`insurance_types = $${idx++}`);
      values.push(JSON.stringify(validTypes));
    }
    if (body.contact !== undefined) {
      const mergedContact = { ...(existing.contact || {}), ...(body.contact || {}) };
      fields.push(`contact = $${idx++}`);
      values.push(JSON.stringify(mergedContact));
    }
    if (body.details !== undefined) {
      const mergedDetails = { ...(existing.details || {}), ...(body.details || {}) };
      fields.push(`details = $${idx++}`);
      values.push(JSON.stringify(mergedDetails));
    }
    if (body.verification_status !== undefined) {
      fields.push(`verification_status = $${idx++}`);
      values.push(body.verification_status);
    }
    const nextIsActive =
      body.verification_status !== undefined && body.verification_status !== "verified"
        ? false
        : body.is_active;
    if (nextIsActive !== undefined) {
      fields.push(`is_active = $${idx++}`);
      values.push(nextIsActive);
    }
    if (body.deactivation_reason !== undefined) {
      fields.push(`deactivation_reason = $${idx++}`);
      values.push(body.deactivation_reason || null);
    }

    fields.push(`updated_by = $${idx++}`, `updated_at = NOW()`);
    values.push(admin.id, companyId);

    await query(
      `UPDATE companies SET ${fields.join(", ")} WHERE id = $${idx} AND deleted_at IS NULL`,
      values
    );

    if (nextIsActive === false) {
      await query(
        `UPDATE policies SET status = 'disabled', updated_by = $1, updated_at = NOW() WHERE company_id = $2`,
        [admin.id, companyId]
      );
    } else if (nextIsActive === true) {
      await query(
        `UPDATE policies SET status = 'active', updated_by = $1, updated_at = NOW() WHERE company_id = $2`,
        [admin.id, companyId]
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err?.code === "23505") {
      return NextResponse.json(
        { message: "A company with this short code or IRDAI registration number already exists." },
        { status: 409 }
      );
    }
    console.error("admin/companies/[id] PATCH error:", err);
    return NextResponse.json({ message: "Failed to update company" }, { status: 500 });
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
    const companyId = parsedId.data;

    await withTransaction(async (client) => {
      const refRes = await client.query(
        `SELECT (
           EXISTS (
             SELECT 1 FROM applications a
             JOIN policies p ON p.id = a.policy_id
             WHERE p.company_id = $1
           ) OR EXISTS (
             SELECT 1 FROM shared_link_policies slp
             JOIN policies p ON p.id = slp.policy_id
             WHERE p.company_id = $1
           )
         ) AS has_refs`,
        [companyId]
      );

      if (refRes.rows[0]?.has_refs) {
        await client.query(
          `UPDATE agent_companies SET deleted_at = NOW(), deleted_by = $1 WHERE company_id = $2 AND deleted_at IS NULL`,
          [admin.id, companyId]
        );
        await client.query(
          `UPDATE policies SET status = 'disabled', deleted_at = NOW(), deleted_by = $1 WHERE company_id = $2 AND deleted_at IS NULL`,
          [admin.id, companyId]
        );
        await client.query(
          `UPDATE companies SET is_active = false, deleted_at = NOW(), deleted_by = $1 WHERE id = $2`,
          [admin.id, companyId]
        );
      } else {
        await client.query(`DELETE FROM agent_companies WHERE company_id = $1`, [companyId]);
        await client.query(`DELETE FROM policies WHERE company_id = $1`, [companyId]);
        await client.query(`DELETE FROM companies WHERE id = $1`, [companyId]);
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("admin/companies/[id] DELETE error:", err);
    return NextResponse.json({ message: "Failed to delete company" }, { status: 500 });
  }
}
