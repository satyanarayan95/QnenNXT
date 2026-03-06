import { supabase } from "@/lib/supabase";
import { auth } from "@/auth";
import { NextResponse } from "next/server";

async function getUserId(email) {
  const { data } = await supabase
    .from("users")
    .select("id")
    .eq("email", email)
    .single();
  return data?.id;
}

function isAdminOrOwner(role) {
  return role === "admin" || role === "owner";
}

// GET /api/attendance?date=2026-03-04&userId=<uuid>&all=true
// Admin can: pass userId for one BDE, or all=true for all BDEs on that date
export async function GET(req) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date") || new Date().toISOString().slice(0, 10);
  const requestedUserId = searchParams.get("userId");
  const fetchAll = searchParams.get("all") === "true";
  const isPrivileged = isAdminOrOwner(session.user.role);

  // Admin requests all users' attendance for a date
  if (fetchAll && isPrivileged) {
    const { data, error } = await supabase
      .from("attendance")
      .select("*, users(id, name, email, image, role)")
      .eq("date", date);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json(data || []);
  }

  // Determine target user
  let targetUserId;
  if (requestedUserId && isPrivileged) {
    targetUserId = requestedUserId;
  } else {
    targetUserId = await getUserId(session.user.email);
  }

  if (!targetUserId) {
    return NextResponse.json({
      status: "idle", sessions: [], elapsed_seconds: 0,
      punch_in_time: null, punch_in_objectives: "", punch_out_summary: "",
    });
  }

  const { data, error } = await supabase
    .from("attendance")
    .select("*, users(name, email)")
    .eq("user_id", targetUserId)
    .eq("date", date)
    .single();

  if (error && error.code !== "PGRST116") {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data || {
    status: "idle", sessions: [], elapsed_seconds: 0,
    punch_in_time: null, punch_in_objectives: "", punch_out_summary: "",
  });
}

// POST /api/attendance — upsert attendance record
// Requires punch_in_objectives when punching in, punch_out_summary when punching out
export async function POST(req) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Admins should not punch in/out
  if (isAdminOrOwner(session.user.role)) {
    return NextResponse.json({ error: "Admin users do not use attendance" }, { status: 403 });
  }

  const userId = await getUserId(session.user.email);
  if (!userId) {
    return NextResponse.json({ error: "User not synced" }, { status: 400 });
  }

  const body = await req.json();
  const date = body.date || new Date().toISOString().slice(0, 10);

  // Validate mandatory objectives on punch-in
  if (body.status === "in" && !body.punchInObjectives?.replace(/<[^>]*>/g, "").trim()) {
    // Only enforce on first punch-in (not resume from break)
    const { data: existing } = await supabase
      .from("attendance")
      .select("status")
      .eq("user_id", userId)
      .eq("date", date)
      .single();

    // If no existing record or idle → first punch-in, objectives required
    if (!existing || existing.status === "idle") {
      return NextResponse.json(
        { error: "You must write today's objectives before punching in" },
        { status: 400 }
      );
    }
  }

  // Validate mandatory summary on punch-out
  if (body.status === "out" && !body.punchOutSummary?.replace(/<[^>]*>/g, "").trim()) {
    return NextResponse.json(
      { error: "You must write what you accomplished before punching out" },
      { status: 400 }
    );
  }

  const upsertData = {
    user_id: userId,
    date,
    status: body.status ?? "idle",
    punch_in_time: body.punchInTime || null,
    sessions: body.sessions ?? [],
    elapsed_seconds: body.elapsedSeconds ?? 0,
    updated_at: new Date().toISOString(),
  };

  // Only set objectives/summary fields when provided (don't overwrite on break toggle)
  if (body.punchInObjectives !== undefined) {
    upsertData.punch_in_objectives = body.punchInObjectives;
  }
  if (body.punchOutSummary !== undefined) {
    upsertData.punch_out_summary = body.punchOutSummary;
  }

  const { data, error } = await supabase
    .from("attendance")
    .upsert(upsertData, { onConflict: "user_id,date" })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
