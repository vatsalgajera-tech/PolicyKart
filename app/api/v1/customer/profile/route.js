import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";

export async function GET() {
    try {
        const customer = await getApiUser(["customer"]);
        if (!customer) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }
        const [res, settingsRes] = await Promise.all([
            query(
                `SELECT id, user_code, name, email, mobile, basic_details
         FROM users WHERE id = $1 LIMIT 1`,
                [customer.id]
            ),
            query(
                `SELECT id, platform_charge_rate, gst_rate, tds_rate, registration_fee
         FROM settings ORDER BY id DESC LIMIT 1`
            ),
        ]);
        return NextResponse.json({
            profile: res.rows[0] || null,
            settings: settingsRes.rows[0] || null,
        });
    } catch (err) {
        console.error("customer/profile GET error:", err);
        return NextResponse.json({ message: "Failed to load profile" }, { status: 500 });
    }
}

export async function PATCH(req) {
    try {
        const customer = await getApiUser(["customer"]);
        if (!customer) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }
        const body = await req.json();

        if (body.action === "update_settings") {
            const { platform_charge_rate, gst_rate, tds_rate, registration_fee } = body;
            const existing = await query(`SELECT id FROM settings ORDER BY id DESC LIMIT 1`);
            if (existing.rows[0]) {
                await query(
                    `UPDATE settings
           SET platform_charge_rate = $1, gst_rate = $2, tds_rate = $3, registration_fee = $4,
               updated_at = NOW(), updated_by = $5
           WHERE id = $6`,
                    [
                        Number(platform_charge_rate ?? 5),
                        Number(gst_rate ?? 18),
                        Number(tds_rate ?? 5),
                        Number(registration_fee ?? 1500),
                        customer.id,
                        existing.rows[0].id,
                    ]
                );
            } else {
                await query(
                    `INSERT INTO settings (platform_charge_rate, gst_rate, tds_rate, registration_fee, created_by, updated_by)
           VALUES ($1, $2, $3, $4, $5, $5)`,
                    [
                        Number(platform_charge_rate ?? 5),
                        Number(gst_rate ?? 18),
                        Number(tds_rate ?? 5),
                        Number(registration_fee ?? 1500),
                        customer.id,
                    ]
                );
            }
            return NextResponse.json({ message: "Platform settings updated." });
        }

        if (body.action === "change_password") {
            const { currentPassword, newPassword } = body;
            if (!currentPassword || !newPassword) {
                return NextResponse.json({ message: "All password fields are required." }, { status: 400 });
            }
            const res = await query(`SELECT password_hash FROM users WHERE id = $1 LIMIT 1`, [customer.id]);
            const valid = res.rows[0]?.password_hash && (await bcrypt.compare(currentPassword, res.rows[0].password_hash));
            if (!valid) {
                return NextResponse.json({ message: "Current password is incorrect." }, { status: 400 });
            }
            const hash = await bcrypt.hash(newPassword, 10);
            await query(`UPDATE users SET password_hash = $1, updated_at = NOW(), updated_by = $2 WHERE id = $2`, [
                hash,
                customer.id,
            ]);
            return NextResponse.json({ message: "Password updated successfully." });
        }

        const { name, mobile, email } = body;
        if (!name || !email) {
            return NextResponse.json({ message: "Name and email are required." }, { status: 400 });
        }

        await query(
            `UPDATE users
       SET name = $1, mobile = $2, email = $3, updated_at = NOW(), updated_by = $4
       WHERE id = $4`,
            [String(name).trim(), mobile ? String(mobile).trim() : null, String(email).trim().toLowerCase(), customer.id]
        );

        return NextResponse.json({ message: "Profile updated successfully." });
    } catch (err) {
        console.error("customer/profile PATCH error:", err);
        return NextResponse.json({ message: "Failed to update profile" }, { status: 500 });
    }
}
