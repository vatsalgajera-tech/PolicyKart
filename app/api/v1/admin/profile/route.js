import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";
import { fetchUserProfile, handleProfilePatch } from "@/lib/profile";
import { updateSettingsSchema } from "@/lib/validators/catalog";
import { parseWithSchema } from "@/lib/validators/parse";

export async function GET() {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const [profile, settingsRes] = await Promise.all([
      fetchUserProfile(admin.id),
      query(
        `SELECT id, platform_charge_rate, gst_rate, tds_rate, registration_fee
         FROM settings ORDER BY id DESC LIMIT 1`
      ),
    ]);
    return NextResponse.json({
      profile,
      settings: settingsRes.rows[0] || null,
    });
  } catch (err) {
    console.error("admin/profile GET error:", err);
    return NextResponse.json({ message: "Failed to load profile" }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    const admin = await getApiUser(["admin"]);
    if (!admin) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const body = await req.json();

    if (body.action === "update_settings") {
      const parsedSettings = parseWithSchema(updateSettingsSchema, body);
      if (!parsedSettings.success) {
        return NextResponse.json({ message: parsedSettings.message }, { status: 400 });
      }
      const { platform_charge_rate, gst_rate, tds_rate, registration_fee } = parsedSettings.data;
      const existing = await query(`SELECT id FROM settings ORDER BY id DESC LIMIT 1`);
      if (existing.rows[0]) {
        await query(
          `UPDATE settings
           SET platform_charge_rate = $1, gst_rate = $2, tds_rate = $3, registration_fee = $4,
               updated_at = NOW(), updated_by = $5
           WHERE id = $6`,
          [platform_charge_rate, gst_rate, tds_rate, registration_fee, admin.id, existing.rows[0].id]
        );
      } else {
        await query(
          `INSERT INTO settings (platform_charge_rate, gst_rate, tds_rate, registration_fee, created_by, updated_by)
           VALUES ($1, $2, $3, $4, $5, $5)`,
          [platform_charge_rate, gst_rate, tds_rate, registration_fee, admin.id]
        );
      }
      return NextResponse.json({ message: "Platform settings updated." });
    }

    return await handleProfilePatch(admin.id, body);
  } catch (err) {
    console.error("admin/profile PATCH error:", err);
    return NextResponse.json({ message: "Failed to update profile" }, { status: 500 });
  }
}
