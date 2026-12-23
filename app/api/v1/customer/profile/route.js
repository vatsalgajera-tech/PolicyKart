import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth";
import { fetchUserProfile, handleProfilePatch } from "@/lib/profile";

export async function GET() {
  try {
    const customer = await getApiUser(["customer"]);
    if (!customer) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const profile = await fetchUserProfile(customer.id);
    return NextResponse.json({ profile });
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
    return await handleProfilePatch(customer.id, body);
  } catch (err) {
    console.error("customer/profile PATCH error:", err);
    return NextResponse.json({ message: "Failed to update profile" }, { status: 500 });
  }
}
