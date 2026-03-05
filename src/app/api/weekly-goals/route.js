import { supabase } from "@/lib/supabase";
import { auth } from "@/auth";
import { NextResponse } from "next/server";

async function getUserId(email) {
  const { data } = await supabase.from("users").select("id").eq("email", email).single();
  return data?.id;
}

function isAdminOrOwner(role) {
  return role === "admin" || role === "owner";
}

// GET /api/weekly-goals?weekStart=2026-03-03&userId=<uuid>
// Admin/owner can pass userId to see any BDE's weekly goals
export async function GET(req) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const weekStart = searchParams.get("weekStart");
  if (!weekStart) return NextResponse.json({ error: "weekStart required" }, { status: 400 });

  const requestedUserId = searchParams.get("userId");
  const isPrivileged = isAdminOrOwner(session.user.role);

  let targetUserId;
  if (requestedUserId && isPrivileged) {
    targetUserId = requestedUserId;
  } else {
    targetUserId = await getUserId(session.user.email);
  }

  if (!targetUserId) return NextResponse.json({ weekGoal: "", dayGoals: {} });

  const { data, error } = await supabase
    .from("weekly_goals")
    .select("*, users(name, email)")
    .eq("user_id", targetUserId)
    .eq("week_start", weekStart)
    .single();

  if (error && error.code !== "PGRST116") {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data || { weekGoal: "", dayGoals: {} });
}

// POST /api/weekly-goals — upsert weekly goal
export async function POST(req) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = await getUserId(session.user.email);
  if (!userId) return NextResponse.json({ error: "User not synced" }, { status: 400 });

  const body = await req.json();
  if (!body.weekStart) return NextResponse.json({ error: "weekStart required" }, { status: 400 });

  const { data, error } = await supabase
    .from("weekly_goals")
    .upsert(
      {
        user_id: userId,
        week_start: body.weekStart,
        week_goal: body.weekGoal ?? "",
        day_goals: body.dayGoals ?? {},
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,week_start" }
    )
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
