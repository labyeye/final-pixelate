import { NextResponse } from "next/server";
import * as svc from "@/lib/services";
import { requireRole } from "@/lib/require-auth";

export async function GET(request: Request) {
  const auth = requireRole(request, ["admin", "staff"]);
  if (auth.error) return auth.error;

  try {
    const users = await svc.getUsers();
    const directory = users.map((user: any) => ({
      id: String(user._id ?? user.id),
      name: user.name || "",
      avatar: user.avatar || user.avatarUrl || user.profilePicture || null,
      role: user.role || "staff",
      jobRole: user.jobRole || "",
    }));
    return NextResponse.json(directory, {
      headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=60" },
    });
  } catch (error: any) {
    console.error("Failed to load user directory:", error);
    return NextResponse.json(
      { error: error.message || "Failed to load user directory" },
      { status: 500 },
    );
  }
}
