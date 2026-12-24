import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";

export async function GET() {
  try {
    const agent = await getApiUser(["agent"]);
    if (!agent) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const [res, catRes] = await Promise.all([
      query(
        `SELECT
           p.*,
           c.name AS company_name,
           c.short_code AS company_code,
           cat.name AS category_name
         FROM policies p
         JOIN companies c ON c.id = p.company_id
         JOIN categories cat ON cat.id = p.category_id
         JOIN agent_companies ac ON ac.company_id = c.id
         WHERE ac.agent_id = $1
           AND ac.status = 'approved'
           AND ac.deleted_at IS NULL
           AND c.is_active = true
           AND c.deleted_at IS NULL
           AND cat.is_active = true
           AND cat.deleted_at IS NULL
           AND p.status = 'active'
           AND p.deleted_at IS NULL
         ORDER BY p.id DESC`,
        [agent.id]
      ),
      query(
        `SELECT id, name
         FROM categories
         WHERE is_active = true AND deleted_at IS NULL
         ORDER BY id ASC`
      ),
    ]);

    return NextResponse.json({ policies: res.rows, categories: catRes.rows });
  } catch (err) {
    console.error("agent/policies GET error:", err);
    return NextResponse.json({ message: "Failed to load policies" }, { status: 500 });
  }
}
