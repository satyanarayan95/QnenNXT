import { supabase } from "@/lib/supabase";
import { auth } from "@/auth";
import { NextResponse } from "next/server";

// Helper: get user DB id from email
async function getUserId(email) {
  const { data } = await supabase
    .from("users")
    .select("id")
    .eq("email", email)
    .single();
  return data?.id;
}

// Helper: convert camelCase lead to snake_case DB row
function toDbLead(lead) {
  const str = (v) => v ?? "";
  const dateOrNull = (v) => (v && v.trim?.() ? v : null);
  const numOrNull = (v) => {
    if (v === "" || v === null || v === undefined) return null;
    const n = Number(v);
    return isNaN(n) ? null : n;
  };

  return {
    contact_name: str(lead.contactName),
    company_name: str(lead.companyName),
    phone: str(lead.phone),
    email: str(lead.email),
    website: str(lead.website),
    linkedin: str(lead.linkedin),
    twitter: str(lead.twitter),
    industry: str(lead.industry),
    company_size: str(lead.companySize),
    location: str(lead.location),
    lead_source: str(lead.leadSource),
    lead_quality: lead.leadQuality || "Cold",
    quality_score: numOrNull(lead.qualityScore),
    reason_for_shortlisting: str(lead.reasonForShortlisting),
    pain_points: str(lead.painPoints),
    decision_maker: lead.decisionMaker || "Yes",
    lead_status: lead.leadStatus || "New",
    reachout_timeline: str(lead.reachoutTimeline),
    first_reachout_date: dateOrNull(lead.firstReachoutDate),
    reachout_method: str(lead.reachoutMethod),
    lead_response: str(lead.leadResponse),
    response_date: dateOrNull(lead.responseDate),
    connected_date_time: str(lead.connectedDateTime),
    follow_up_count: numOrNull(lead.followUpCount) ?? 0,
    next_follow_up_date: dateOrNull(lead.nextFollowUpDate),
    meeting_scheduled: lead.meetingScheduled || "No",
    meeting_date_time: str(lead.meetingDateTime),
    deal_value: numOrNull(lead.dealValue),
    conversion_probability: numOrNull(lead.conversionProbability),
    lead_found_date: dateOrNull(lead.leadFoundDate),
    notes: str(lead.notes),
  };
}

// Helper: convert snake_case DB row to camelCase lead
function fromDbLead(row) {
  return {
    id: String(row.id).padStart(3, "0"),
    dbId: row.id,
    contactName: row.contact_name ?? "",
    companyName: row.company_name ?? "",
    phone: row.phone ?? "",
    email: row.email ?? "",
    website: row.website ?? "",
    linkedin: row.linkedin ?? "",
    twitter: row.twitter ?? "",
    industry: row.industry ?? "",
    companySize: row.company_size ?? "",
    location: row.location ?? "",
    leadSource: row.lead_source ?? "",
    leadQuality: row.lead_quality ?? "Cold",
    qualityScore: row.quality_score,
    reasonForShortlisting: row.reason_for_shortlisting ?? "",
    painPoints: row.pain_points ?? "",
    decisionMaker: row.decision_maker ?? "Yes",
    leadStatus: row.lead_status ?? "New",
    reachoutTimeline: row.reachout_timeline ?? "",
    firstReachoutDate: row.first_reachout_date ?? "",
    reachoutMethod: row.reachout_method ?? "",
    leadResponse: row.lead_response ?? "",
    responseDate: row.response_date ?? "",
    connectedDateTime: row.connected_date_time ?? "",
    followUpCount: row.follow_up_count ?? 0,
    nextFollowUpDate: row.next_follow_up_date ?? "",
    meetingScheduled: row.meeting_scheduled ?? "No",
    meetingDateTime: row.meeting_date_time ?? "",
    dealValue: row.deal_value,
    conversionProbability: row.conversion_probability,
    leadFoundDate: row.lead_found_date ?? "",
    notes: row.notes ?? "",
    ownerId: row.owner_id,
    lastUpdated: row.updated_at ?? "",
  };
}

// GET /api/leads — fetch all leads (admin sees all, BDE sees own)
export async function GET() {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isAdmin = session.user.role === "admin" || session.user.role === "owner";
  let query = supabase.from("leads").select("*").order("id", { ascending: true });

  if (!isAdmin) {
    const userId = await getUserId(session.user.email);
    if (userId) query = query.eq("owner_id", userId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json((data || []).map(fromDbLead));
}

// POST /api/leads — create lead(s). Body: single lead or { leads: [...] }
export async function POST(req) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = await getUserId(session.user.email);
  const body = await req.json();

  // Mass import: body.leads is an array
  const leadsArr = body.leads ? body.leads : [body];

  const rows = leadsArr.map((l) => ({
    ...toDbLead(l),
    owner_id: userId,
    updated_at: new Date().toISOString(),
  }));

  const { data, error } = await supabase
    .from("leads")
    .insert(rows)
    .select();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json((data || []).map(fromDbLead));
}

// PUT /api/leads — update a lead. Body: { dbId, ...fields }
export async function PUT(req) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { dbId, ...rest } = body;

  if (!dbId) {
    return NextResponse.json({ error: "dbId required" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("leads")
    .update({ ...toDbLead(rest), updated_at: new Date().toISOString() })
    .eq("id", dbId)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(fromDbLead(data));
}

// DELETE /api/leads?id=123 — delete a lead by DB id
export async function DELETE(req) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }

  const { error } = await supabase.from("leads").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
