import { supabase } from "@/lib/supabase";
import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { format, subWeeks, startOfWeek } from "date-fns";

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

  if (!targetUserId) return NextResponse.json({ weekGoal: "", dayGoals: {}, submitted: false, last_week_review: "" });

  const { data, error } = await supabase
    .from("weekly_goals")
    .select("*, users(name, email)")
    .eq("user_id", targetUserId)
    .eq("week_start", weekStart)
    .single();

  if (error && error.code !== "PGRST116") {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data || { weekGoal: "", dayGoals: {}, submitted: false, last_week_review: "" });
}

// POST /api/weekly-goals — upsert weekly goal
// Enforces: can't write current week goals until last week's review is submitted
// Once submitted, no further edits allowed
export async function POST(req) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = await getUserId(session.user.email);
  if (!userId) return NextResponse.json({ error: "User not synced" }, { status: 400 });

  const body = await req.json();
  if (!body.weekStart) return NextResponse.json({ error: "weekStart required" }, { status: 400 });

  // Check if current week's goals are already submitted (locked)
  const { data: existing } = await supabase
    .from("weekly_goals")
    .select("submitted")
    .eq("user_id", userId)
    .eq("week_start", body.weekStart)
    .single();

  if (existing?.submitted && !body.lastWeekReview && !body.forceReviewOnly) {
    return NextResponse.json(
      { error: "This week's goals have been submitted and cannot be modified" },
      { status: 403 }
    );
  }

  // If submitting goals (not just review), check last week's review exists
  if (body.submitted && body.weekGoal) {
    const prevWeekStart = format(
      startOfWeek(subWeeks(new Date(body.weekStart), 1), { weekStartsOn: 1 }),
      "yyyy-MM-dd"
    );
    const { data: prevWeek } = await supabase
      .from("weekly_goals")
      .select("last_week_review, submitted")
      .eq("user_id", userId)
      .eq("week_start", prevWeekStart)
      .single();

    // Only enforce if prev week record exists and has goals but no review
    // Don't enforce for the very first week (no prev record)
    if (prevWeek && prevWeek.week_goal && !prevWeek.last_week_review?.replace(/<[^>]*>/g, "").trim()) {
      return NextResponse.json(
        { error: "You must submit last week's review before submitting this week's goals" },
        { status: 400 }
      );
    }
  }

  const upsertData = {
    user_id: userId,
    week_start: body.weekStart,
    updated_at: new Date().toISOString(),
  };

  // Only set fields that are provided
  if (body.weekGoal !== undefined) upsertData.week_goal = body.weekGoal;
  if (body.dayGoals !== undefined) upsertData.day_goals = body.dayGoals;
  if (body.submitted !== undefined) upsertData.submitted = body.submitted;
  if (body.lastWeekReview !== undefined) upsertData.last_week_review = body.lastWeekReview;

  const { data, error } = await supabase
    .from("weekly_goals")
    .upsert(upsertData, { onConflict: "user_id,week_start" })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
