import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { query, withTransaction } from "@/lib/db";
import { getApiUser } from "@/lib/auth";
import { logEvent } from "@/lib/tracking";
import { createShareLinkSchema, updateShareLinkSchema } from "@/lib/validators/catalog";
import { parseWithSchema } from "@/lib/validators/parse";

export async function GET() {
  try {
    const agent = await getApiUser(["agent"]);
    if (!agent) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const [custRes, polRes, linksRes, catRes] = await Promise.all([
      query(
        // Customer details
        `SELECT u.id, u.user_code, u.name, u.email, u.mobile, u.basic_details, cir.requirements
         FROM customer_insure_require cir
         JOIN users u ON u.id = cir.customer_user_id AND u.deleted_at IS NULL
         WHERE cir.agent_user_id = $1 AND cir.deleted_at IS NULL
         ORDER BY u.name ASC`,
        [agent.id]
      ),
      query(
        // Policy + Company + Category Details
        `SELECT
           p.id, p.name, p.uin, p.coverage, p.premium, p.term_months, p.commission_rate,
           p.eligibility_rules, p.product_details,
           c.id AS company_id, c.name AS company_name, c.short_code AS company_code,
           cat.name AS category_name
         FROM policies p
         JOIN companies c ON c.id = p.company_id
         JOIN categories cat ON cat.id = p.category_id
         JOIN agent_companies ac ON ac.company_id = c.id
         WHERE ac.agent_id = $1
           AND ac.status = 'approved'
           AND ac.deleted_at IS NULL
           AND c.is_active = true AND c.deleted_at IS NULL
           AND cat.is_active = true AND cat.deleted_at IS NULL
           AND p.status = 'active' AND p.deleted_at IS NULL
         ORDER BY c.name ASC, p.name ASC`,
        [agent.id]
      ),
      query(
        // Share Links + Customer Details + Policy Count + Application Status 
        `SELECT
           sl.id, sl.customer_id, sl.token, sl.message, sl.expires_at, sl.opened_at, sl.created_at,
           u.name AS customer_name, u.mobile AS customer_mobile, u.email AS customer_email, u.user_code AS customer_code,
           COUNT(DISTINCT slp.policy_id)::int AS policies_count,
           EXISTS(
             SELECT 1 FROM applications a
             WHERE a.shared_link_id = sl.id AND (a.payment_id IS NOT NULL OR a.status <> 'draft')
           ) AS is_used
         FROM shared_links sl
         JOIN users u ON u.id = sl.customer_id AND u.deleted_at IS NULL
         LEFT JOIN shared_link_policies slp ON slp.shared_link_id = sl.id
         WHERE sl.agent_id = $1 AND sl.deleted_at IS NULL
         GROUP BY sl.id, u.id
         ORDER BY sl.id DESC`,
        [agent.id]
      ),
      query(
        `SELECT id, name
         FROM categories
         WHERE is_active = true AND deleted_at IS NULL
         ORDER BY id ASC`
      ),
    ]);

    return NextResponse.json({
      customers: custRes.rows,
      policies: polRes.rows,
      links: linksRes.rows,
      categories: catRes.rows,
    });
  } catch (err) {
    console.error("agent/links GET error:", err);
    return NextResponse.json({ message: "Failed to load share link data" }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const agent = await getApiUser(["agent"]);
    if (!agent) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const parsed = parseWithSchema(createShareLinkSchema, await req.json());
    if (!parsed.success) {
      return NextResponse.json({ message: parsed.message }, { status: 400 });
    }
    const { customerId, policyIds: ids, message, expiryDays, expiresAt } = parsed.data;

    // Verify customer belongs to this agent
    const custCheck = await query(
      `SELECT 1 FROM customer_insure_require
       WHERE agent_user_id = $1 AND customer_user_id = $2 AND deleted_at IS NULL`,
      [agent.id, Number(customerId)]
    );
    if (custCheck.rows.length === 0) {
      return NextResponse.json(
        { message: "Customer not found in your customer list." },
        { status: 404 }
      );
    }

    // Verify policies belong to agent's approved active companies
    const validPolRes = await query(
      `SELECT p.id
       FROM policies p
       JOIN companies c ON c.id = p.company_id
       JOIN categories cat ON cat.id = p.category_id
       JOIN agent_companies ac ON ac.company_id = c.id
       WHERE ac.agent_id = $1
         AND ac.status = 'approved'
         AND ac.deleted_at IS NULL
         AND c.is_active = true AND c.deleted_at IS NULL
         AND cat.is_active = true AND cat.deleted_at IS NULL
         AND p.status = 'active' AND p.deleted_at IS NULL
         AND p.id = ANY($2::bigint[])`,
      [agent.id, ids]
    );
    const validIds = validPolRes.rows.map((r) => r.id);
    if (validIds.length === 0) {
      return NextResponse.json(
        { message: "Selected policies are not from your approved active companies." },
        { status: 400 }
      );
    }

    // Compute expiry timestamp from expiresAt date or expiryDays
    let expiresAtIso = null;
    if (expiresAt) {
      const parsed = new Date(`${expiresAt}T23:59:59`);
      if (!Number.isNaN(parsed.getTime()) && parsed > new Date()) {
        expiresAtIso = parsed.toISOString();
      }
    }
    const days = Math.max(1, Math.min(365, Number(expiryDays || 7)));
    const token = nanoid(10);

    const link = await withTransaction(async (client) => {
      const ins = expiresAtIso
        ? await client.query(
          `INSERT INTO shared_links (agent_id, customer_id, token, message, expires_at, created_by, updated_by)
             VALUES ($1, $2, $3, $4, $5::timestamptz, $1, $1)
             RETURNING id, customer_id, token, message, expires_at, created_at`,
          [agent.id, Number(customerId), token, String(message || "").trim() || null, expiresAtIso]
        )
        : await client.query(
          `INSERT INTO shared_links (agent_id, customer_id, token, message, expires_at, created_by, updated_by)
             VALUES ($1, $2, $3, $4, NOW() + ($5 || ' days')::interval, $1, $1)
             RETURNING id, customer_id, token, message, expires_at, created_at`,
          [agent.id, Number(customerId), token, String(message || "").trim() || null, days]
        );

      const linkRow = ins.rows[0];
      for (const pid of validIds) {
        await client.query(
          `INSERT INTO shared_link_policies (shared_link_id, policy_id, created_by)
           VALUES ($1, $2, $3)`,
          [linkRow.id, pid, agent.id]
        );
      }
      return linkRow;
    });

    await logEvent({
      userId: agent.id,
      role: "agent",
      category: "share_link",
      event: "policy_shared",
      entityType: "shared_links",
      entityId: link.id,
      details: { customerId: Number(customerId), policyCount: validIds.length, token },
    });

    return NextResponse.json({ link }, { status: 201 });
  } catch (err) {
    console.error("agent/links POST error:", err);
    return NextResponse.json({ message: "Failed to generate link" }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    const agent = await getApiUser(["agent"]);
    if (!agent) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const parsed = parseWithSchema(updateShareLinkSchema, await req.json());
    if (!parsed.success) {
      return NextResponse.json({ message: parsed.message }, { status: 400 });
    }
    const { linkId, action, days } = parsed.data;

    let updated;
    if (action === "restore") {
      const res = await query(
        `UPDATE shared_links
         SET expires_at = NOW() + interval '7 days', updated_by = $1, updated_at = NOW()
         WHERE id = $2 AND agent_id = $1 AND deleted_at IS NULL
         RETURNING id, token, expires_at`,
        [agent.id, Number(linkId)]
      );
      updated = res.rows[0];
    } else if (action === "extend") {
      const extDays = Math.max(1, Math.min(90, Number(days || 7)));
      const res = await query(
        `UPDATE shared_links
         SET expires_at = GREATEST(expires_at, NOW()) + ($3 || ' days')::interval,
             updated_by = $1, updated_at = NOW()
         WHERE id = $2 AND agent_id = $1 AND deleted_at IS NULL
         RETURNING id, token, expires_at`,
        [agent.id, Number(linkId), extDays]
      );
      updated = res.rows[0];
    } else if (action === "regenerate") {
      const newToken = nanoid(10);
      const res = await query(
        `UPDATE shared_links
         SET token = $3,
             opened_at = NULL,
             expires_at = GREATEST(expires_at, NOW() + interval '7 days'),
             updated_by = $1, updated_at = NOW()
         WHERE id = $2 AND agent_id = $1 AND deleted_at IS NULL
         RETURNING id, token, expires_at`,
        [agent.id, Number(linkId), newToken]
      );
      updated = res.rows[0];
    } else {
      // revoke
      const res = await query(
        `UPDATE shared_links
         SET expires_at = NOW(), updated_by = $1, updated_at = NOW()
         WHERE id = $2 AND agent_id = $1 AND deleted_at IS NULL
         RETURNING id, token, expires_at`,
        [agent.id, Number(linkId)]
      );
      updated = res.rows[0];
    }

    if (!updated) {
      return NextResponse.json({ message: "Link not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, link: updated });
  } catch (err) {
    console.error("agent/links PATCH error:", err);
    return NextResponse.json({ message: "Failed to update link" }, { status: 500 });
  }
}
