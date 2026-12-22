import { NextResponse } from "next/server";
import { query, withTransaction } from "@/lib/db";
import { getApiUser } from "@/lib/auth";
import { positiveIdSchema, saveCustomerSchema } from "@/lib/validators/customer";
import { parseWithSchema } from "@/lib/validators/parse";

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
      let status = "New Customer";
      if (c.has_active_policy) status = "Active Policyholder";
      else if (c.has_application) status = "Policies Applied";
      else if (c.has_opened_link) status = "Link Opened";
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
    const parsed = parseWithSchema(saveCustomerSchema, b);
    if (!parsed.success) {
      return NextResponse.json({ message: parsed.message }, { status: 400 });
    }
    const {
      customerId: editCustomerId,
      name,
      mobile,
      email: rawEmail,
      age,
      gender,
      city,
      income,
      types,
      vehicle,
      health,
      life,
      notes,
    } = parsed.data;
    const email = rawEmail || `${mobile}@customer.policykart.com`;

    const requirements = {
      types,
      age,
      income,
      gender,
      city,
      vehicle,
      health,
      life,
      notes,
    };

    const result = await withTransaction(async (client) => {
      // Check existing user by mobile across all roles/states
      const existingByMobile = await client.query(
        `SELECT id, role, deleted_at FROM users WHERE mobile = $1 LIMIT 1`,
        [mobile]
      );
      const mobileMatch = existingByMobile.rows[0];

      if (mobileMatch && mobileMatch.role !== "customer") {
        const err = new Error("This mobile number is already registered to an agent or admin account.");
        err.status = 409;
        throw err;
      }

      let customerId = mobileMatch?.id || editCustomerId || null;
      const linkedExisting = Boolean(mobileMatch && !editCustomerId);

      // Check email conflict against any other user
      const emailConflict = await client.query(
        `SELECT id FROM users WHERE lower(email) = lower($1) AND ($2::bigint IS NULL OR id <> $2) LIMIT 1`,
        [email, customerId]
      );
      if (emailConflict.rows.length > 0) {
        const err = new Error("This email address is already registered to another user. Please use a different email.");
        err.status = 409;
        throw err;
      }

      const basicDetails = JSON.stringify({
        city,
        gender,
        age,
      });

      if (!customerId) {
        const ins = await client.query(
          `INSERT INTO users (role, name, email, mobile, password_hash, basic_details, created_by, updated_by)
           VALUES ('customer', $1, $2, $3, NULL, $4, $5, $5)
           RETURNING id`,
          [name, email, mobile, basicDetails, agent.id]
        );
        customerId = ins.rows[0].id;
      } else if (editCustomerId || mobileMatch?.deleted_at) {
        await client.query(
          `UPDATE users
           SET name = $1, email = $2, basic_details = $3, deleted_at = NULL, deleted_by = NULL, updated_by = $4, updated_at = NOW()
           WHERE id = $5 AND role = 'customer'`,
          [name, email, basicDetails, agent.id, customerId]
        );
      }

      await client.query(
        `INSERT INTO customer_insure_require (agent_user_id, customer_user_id, requirements, created_by, updated_by)
         VALUES ($1, $2, $3, $1, $1)
         ON CONFLICT (agent_user_id, customer_user_id) DO UPDATE SET
           requirements = EXCLUDED.requirements,
           deleted_at = NULL,
           deleted_by = NULL,
           updated_by = $1,
           updated_at = NOW()`,
        [agent.id, customerId, JSON.stringify(requirements)]
      );

      return { customerId, linkedExisting };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err?.status) {
      return NextResponse.json({ message: err.message }, { status: err.status });
    }
    if (err?.code === "23505") {
      return NextResponse.json(
        { message: "A customer with this mobile number or email already exists." },
        { status: 409 }
      );
    }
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
    const parsedId = parseWithSchema(positiveIdSchema, searchParams.get("customerId"));
    if (!parsedId.success) {
      return NextResponse.json({ message: "customerId is required" }, { status: 400 });
    }

    await query(
      `UPDATE customer_insure_require
       SET deleted_at = NOW(), deleted_by = $1
       WHERE agent_user_id = $1 AND customer_user_id = $2`,
      [agent.id, parsedId.data]
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("agent/customers DELETE error:", err);
    return NextResponse.json({ message: "Failed to remove customer" }, { status: 500 });
  }
}
