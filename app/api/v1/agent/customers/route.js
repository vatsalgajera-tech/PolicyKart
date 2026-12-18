import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { query, withTransaction } from "@/lib/db";
import { getApiUser } from "@/lib/auth";

export async function GET() {
  try {
    const agent = await getApiUser(["agent"]);
    if (!agent) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const res = await query(
      `SELECT
         u.id,
         u.user_code,
         u.name,
         u.email,
         u.mobile,
         u.basic_details,
         cir.requirements,
         cir.created_at,
         EXISTS(
           SELECT 1 FROM applications a
           WHERE a.customer_id = u.id AND a.agent_id = $1 AND a.status = 'approved'
         ) AS has_active_policy,
         EXISTS(
           SELECT 1 FROM applications a
           WHERE a.customer_id = u.id AND a.agent_id = $1
         ) AS has_application,
         EXISTS(
           SELECT 1 FROM shared_links sl
           WHERE sl.customer_id = u.id AND sl.agent_id = $1 AND sl.opened_at IS NOT NULL
         ) AS has_opened_link
       FROM customer_insure_require cir
       JOIN users u ON u.id = cir.customer_user_id
       WHERE cir.agent_user_id = $1
         AND cir.deleted_at IS NULL
         AND u.deleted_at IS NULL
       ORDER BY cir.updated_at DESC`,
      [agent.id]
    );

    const customers = res.rows.map((c) => {
      let status = "New";
      if (c.has_active_policy) status = "Active";
      else if (c.has_application) status = "Applied";
      else if (c.has_opened_link) status = "Opened";
      return { ...c, status };
    });

    return NextResponse.json({ customers });
  } catch (err) {
    console.error("agent/customers GET error:", err);
    return NextResponse.json({ message: "Failed to load customers" }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const agent = await getApiUser(["agent"]);
    if (!agent) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const b = await req.json();

    const name = String(b.name || "").trim();
    const mobile = String(b.mobile || "").trim();
    const email = String(b.email || "").trim().toLowerCase() || `${mobile}@customer.policykart.com`;

    if (!name || !mobile) {
      return NextResponse.json({ message: "Full Name and Mobile Number are required." }, { status: 400 });
    }

    const requirements = {
      types: Array.isArray(b.types) ? b.types : [],
      age: Number(b.age || 30),
      income: Number(b.income || 0),
      gender: b.gender || "Male",
      city: b.city || "",
      vehicle: b.vehicle || {},
      health: b.health || {},
      life: b.life || {},
      notes: b.notes || "",
    };

    const result = await withTransaction(async (client) => {
      // Duplicate Guard (CUS-4): check existing customer by mobile
      const existing = await client.query(
        `SELECT id FROM users WHERE mobile = $1 AND role = 'customer' AND deleted_at IS NULL LIMIT 1`,
        [mobile]
      );

      let customerId = existing.rows[0]?.id;
      let linkedExisting = Boolean(customerId);

      if (!customerId) {
        const hash = await bcrypt.hash("customer123", 10);
        const ins = await client.query(
          `INSERT INTO users (role, name, email, mobile, password_hash, basic_details, created_by, updated_by)
           VALUES ('customer', $1, $2, $3, $4, $5, $6, $6)
           RETURNING id`,
          [
            name,
            email,
            mobile,
            hash,
            JSON.stringify({ city: b.city || "", gender: b.gender || "Male", age: Number(b.age || 30) }),
            agent.id,
          ]
        );
        customerId = ins.rows[0].id;
      }

      await client.query(
        `INSERT INTO customer_insure_require (agent_user_id, customer_user_id, requirements, created_by, updated_by)
         VALUES ($1, $2, $3, $1, $1)
         ON CONFLICT (agent_user_id, customer_user_id) DO UPDATE SET
           requirements = EXCLUDED.requirements,
           deleted_at = NULL,
           updated_by = $1,
           updated_at = NOW()`,
        [agent.id, customerId, JSON.stringify(requirements)]
      );

      return { customerId, linkedExisting };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    console.error("agent/customers POST error:", err);
    return NextResponse.json({ message: "Failed to save customer" }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const agent = await getApiUser(["agent"]);
    if (!agent) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const { searchParams } = new URL(req.url);
    const customerId = searchParams.get("customerId");
    if (!customerId) {
      return NextResponse.json({ message: "customerId is required" }, { status: 400 });
    }

    await query(
      `UPDATE customer_insure_require
       SET deleted_at = NOW(), deleted_by = $1
       WHERE agent_user_id = $1 AND customer_user_id = $2`,
      [agent.id, Number(customerId)]
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("agent/customers DELETE error:", err);
    return NextResponse.json({ message: "Failed to remove customer" }, { status: 500 });
  }
}
