import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";
import { agentCompanyRequestSchema } from "@/lib/validators/catalog";
import { parseWithSchema } from "@/lib/validators/parse";

export async function GET() {
  try {
    const agent = await getApiUser(["agent"]);
    if (!agent) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    if (agent.agent_status !== "approved") {
      return NextResponse.json(
        { message: "Only approved agents can apply for new company partnerships." },
        { status: 403 }
      );
    }

    const [myRes, availRes] = await Promise.all([
      query(
        `SELECT
           c.id,
           c.name,
           c.short_code,
           c.irdai_reg_no,
           c.insurance_types,
           ac.agent_code,
           ac.status AS partnership_status,
           ac.reject_reason,
           COALESCE(
             (SELECT COUNT(*)::int
              FROM policies p
              JOIN categories cat ON cat.id = p.category_id
              WHERE p.company_id = c.id
                AND p.status = 'active'
                AND p.deleted_at IS NULL
                AND cat.is_active = true),
             0
           ) AS active_policies_count
         FROM agent_companies ac
         JOIN companies c ON c.id = ac.company_id
         WHERE ac.agent_id = $1
           AND ac.deleted_at IS NULL
           AND c.is_active = true
           AND c.deleted_at IS NULL
         ORDER BY c.id ASC`,
        [agent.id]
      ),
      query(
        `SELECT id, name, short_code
         FROM companies
         WHERE is_active = true
           AND deleted_at IS NULL
           AND id NOT IN (
             SELECT company_id FROM agent_companies
             WHERE agent_id = $1 AND status IN ('approved', 'pending') AND deleted_at IS NULL
           )
         ORDER BY id ASC`,
        [agent.id]
      ),
    ]);

    return NextResponse.json({
      companies: myRes.rows,
      availableCompanies: availRes.rows,
    });
  } catch (err) {
    console.error("agent/companies GET error:", err);
    return NextResponse.json({ message: "Failed to load companies" }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const agent = await getApiUser(["agent"]);
    if (!agent) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    if (agent.agent_status !== "approved") {
      return NextResponse.json(
        { message: "Only approved agents can apply for new company partnerships." },
        { status: 403 }
      );
    }
    const parsed = parseWithSchema(agentCompanyRequestSchema, await req.json());
    if (!parsed.success) {
      return NextResponse.json({ message: parsed.message }, { status: 400 });
    }
    const { company_id, agent_code } = parsed.data;

    await query(
      `INSERT INTO agent_companies (agent_id, company_id, agent_code, status, created_by, updated_by)
       VALUES ($1, $2, $3, 'pending', $1, $1)
       ON CONFLICT (agent_id, company_id) DO UPDATE SET
         agent_code = EXCLUDED.agent_code,
         status = 'pending',
         reject_reason = NULL,
         updated_by = $1,
         updated_at = NOW()`,
      [agent.id, company_id, agent_code]
    );

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error("agent/companies POST error:", err);
    return NextResponse.json({ message: "Failed to submit company request" }, { status: 500 });
  }
}
