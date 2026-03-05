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

// GET /api/objectives?date=2026-03-04&userId=<uuid>
// Admin/owner can pass userId to see any BDE's objectives
export async function GET(req) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date") || new Date().toISOString().slice(0, 10);
  const requestedUserId = searchParams.get("userId");
  const isPrivileged = isAdminOrOwner(session.user.role);

  // Determine which user's data to fetch
  let targetUserId;
  if (requestedUserId && isPrivileged) {
    targetUserId = requestedUserId;
  } else {
    targetUserId = await getUserId(session.user.email);
  }

  if (!targetUserId) return NextResponse.json([]);

  const { data, error } = await supabase
    .from("objectives")
    .select("*, users(name, email)")
    .eq("user_id", targetUserId)
    .eq("date", date)
    .order("id", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data || []);
}

// POST /api/objectives — add a new objective
export async function POST(req) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = await getUserId(session.user.email);
  if (!userId) return NextResponse.json({ error: "User not synced" }, { status: 400 });

  const body = await req.json();
  const date = body.date || new Date().toISOString().slice(0, 10);

  const { data, error } = await supabase
    .from("objectives")
    .insert({ user_id: userId, date, html: body.html, done: body.done ?? false })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

// PUT /api/objectives — update objective (toggle done or update html)
export async function PUT(req) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const updates = {};
  if (body.html !== undefined) updates.html = body.html;
  if (body.done !== undefined) updates.done = body.done;

  const { data, error } = await supabase
    .from("objectives")
    .update(updates)
    .eq("id", body.id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

// DELETE /api/objectives?id=123
export async function DELETE(req) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const { error } = await supabase.from("objectives").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
