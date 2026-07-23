import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { createNotification } from "@/lib/notify";
import { trackLeadActivity } from "@/lib/trackLeadActivity";

export async function POST(request: NextRequest) {
  const {
    leadId,
    title,
    scheduledAt,
    durationMinutes,
    location,
    notes,
    agentName,
  } = await request.json();

  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    // Inserting with a null user_id would silently create an appointment
    // that the "own calendar" RLS policy (user_id = auth.uid()) then hides
    // from everyone, including the person who just created it.
    return NextResponse.json(
      { error: "Your session has expired. Please log in again." },
      { status: 401 }
    );
  }

  const { data, error } = await supabase
    .from("appointments")
    .insert([
      {
        lead_id: leadId,
        title: title || "Appointment",
        scheduled_at: scheduledAt,
        duration_minutes: durationMinutes || 30,
        location: location || null,
        notes: notes || null,
        agent: agentName || null,
        user_id: user.id,
      },
    ])
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message });
  }

  // Notify agent
  const { data: lead } = await supabase.from("leads").select("name").eq("id", leadId).maybeSingle();
  const apptDate = new Date(scheduledAt).toLocaleDateString("en-IE", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  await createNotification(supabase, user.id, {
    type: "appointment",
    title: `${title || "Appointment"} scheduled`,
    body: `${lead?.name ?? "Lead"} · ${apptDate}${location ? " · " + location : ""}`,
    link: "/calendar",
  });

  // Track on lead activity
  if (leadId) {
    await trackLeadActivity(supabase, leadId, user.id, "appointment",
      `${title || "Appointment"} booked`,
      `${apptDate}${location ? " · " + location : ""}`);
  }

  return NextResponse.json({ appointment: data });
}
