import { supabase } from "@/lib/supabase";
import { auth } from "@/auth";
import { NextResponse } from "next/server";

// GET /api/activity?date=2026-03-04&type=all
export async function GET(req) {
  const session = await auth();
  if (!session?.user?.email || (session.user.role !== "admin" && session.user.role !== "owner")) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date");
  const type = searchParams.get("type") || "all";

  let query = supabase
    .from("activity_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);

  // Date filter
  if (date) {
    query = query.gte("created_at", `${date}T00:00:00`).lt("created_at", `${date}T23:59:59`);
  }

  // Exclude admin activities from results — only show BDE actions
  query = query.eq("role", "bde");

  // Type filter
  if (type === "suspicious") {
    query = query.not("flag", "is", null);
  } else if (type === "leads") {
    query = query.ilike("action", "%LEAD%");
  } else if (type === "attendance") {
    query = query.or("action.ilike.%ATTENDANCE%,action.ilike.%LOGIN%,action.ilike.%LOGOUT%");
  } else if (type === "objectives") {
    query = query.or("action.ilike.%OBJECTIVE%,action.ilike.%WEEKLY%");
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data || []);
}

// POST /api/activity — log an activity
// Silently skips logging for admin/owner users
export async function POST(req) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const role = body.role || session.user.role || "bde";

  // Don't log admin/owner activities — silently return success
  if (role === "admin" || role === "owner") {
    return NextResponse.json({ skipped: true });
  }

  // Don't log PAGE_VISIT events (deprecated)
  if (body.action === "PAGE_VISIT") {
    return NextResponse.json({ skipped: true });
  }

  const { data, error } = await supabase
    .from("activity_logs")
    .insert({
      user_email: body.userEmail || session.user.email,
      user_name: body.userName || session.user.name || "Unknown",
      role,
      action: body.action,
      details: body.details || {},
      flag: body.flag || null,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
