import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth";
import { fetchUserProfile, handleProfilePatch } from "@/lib/profile";

export async function GET() {
  try {
    const agent = await getApiUser(["agent"]);
    if (!agent) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const profile = await fetchUserProfile(agent.id);
    return NextResponse.json({ profile });
  } catch (err) {
    console.error("agent/profile GET error:", err);
    return NextResponse.json({ message: "Failed to load profile" }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    const agent = await getApiUser(["agent"]);
    if (!agent) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const body = await req.json();
    return await handleProfilePatch(agent.id, body);
  } catch (err) {
    console.error("agent/profile PATCH error:", err);
    return NextResponse.json({ message: "Failed to update profile" }, { status: 500 });
  }
}
