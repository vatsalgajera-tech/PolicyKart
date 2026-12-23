import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { query } from "@/lib/db";
import { changePasswordSchema } from "@/lib/validators/auth";
import { updateProfileSchema } from "@/lib/validators/customer";
import { parseWithSchema } from "@/lib/validators/parse";

export async function fetchUserProfile(userId) {
  const res = await query(
    `SELECT id, user_code, name, email, mobile, basic_details
     FROM users WHERE id = $1 AND deleted_at IS NULL LIMIT 1`,
    [userId]
  );
  return res.rows[0] || null;
}

export async function handleProfilePatch(userId, body) {
  if (body.action === "change_password") {
    const parsedPw = parseWithSchema(changePasswordSchema, body);
    if (!parsedPw.success) {
      return NextResponse.json({ message: parsedPw.message }, { status: 400 });
    }
    const { currentPassword, newPassword } = parsedPw.data;
    const res = await query(
      `SELECT password_hash FROM users WHERE id = $1 AND deleted_at IS NULL LIMIT 1`,
      [userId]
    );
    const valid =
      res.rows[0]?.password_hash &&
      (await bcrypt.compare(currentPassword, res.rows[0].password_hash));
    if (!valid) {
      return NextResponse.json({ message: "Current password is incorrect." }, { status: 400 });
    }
    const hash = await bcrypt.hash(newPassword, 10);
    await query(
      `UPDATE users SET password_hash = $1, updated_at = NOW(), updated_by = $2 WHERE id = $2 AND deleted_at IS NULL`,
      [hash, userId]
    );
    return NextResponse.json({ message: "Password updated successfully." });
  }

  const parsedProfile = parseWithSchema(updateProfileSchema, body);
  if (!parsedProfile.success) {
    return NextResponse.json({ message: parsedProfile.message }, { status: 400 });
  }
  const { name, mobile, email } = parsedProfile.data;
  const cleanMobile = mobile ? mobile.replace(/\s+/g, "").replace(/^\+91/, "") : null;

  if (cleanMobile && !/^\d{10}$/.test(cleanMobile)) {
    return NextResponse.json(
      { message: "Please enter a valid 10-digit mobile number." },
      { status: 400 }
    );
  }

  const conflict = await query(
    `SELECT id FROM users
     WHERE id <> $1
       AND (lower(email) = lower($2) OR ($3::varchar IS NOT NULL AND mobile = $3))
     LIMIT 1`,
    [userId, email, cleanMobile]
  );
  if (conflict.rows.length > 0) {
    return NextResponse.json(
      { message: "Email or mobile number is already registered to another account." },
      { status: 409 }
    );
  }

  await query(
    `UPDATE users
     SET name = $1,
         mobile = COALESCE($2, mobile),
         email = $3,
         updated_at = NOW(),
         updated_by = $4
     WHERE id = $4 AND deleted_at IS NULL`,
    [name, cleanMobile, email, userId]
  );

  return NextResponse.json({ message: "Profile updated successfully." });
}
