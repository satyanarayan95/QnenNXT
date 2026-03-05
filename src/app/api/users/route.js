import { supabase } from "@/lib/supabase";
import { auth } from "@/auth";
import { NextResponse } from "next/server";

function isAdminOrOwner(role) {
  return role === "admin" || role === "owner";
}

// GET /api/users — list all users (admin/owner only)
export async function GET() {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isAdminOrOwner(session.user.role)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { data, error } = await supabase
    .from("users")
    .select("id, email, name, image, role")
    .order("name", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data || []);
}
