import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getOpenAIClient } from "@/lib/openai";
import { trackLeadActivity } from "@/lib/trackLeadActivity";
import { isDemoMode } from "@/lib/demo/config";
import { getDemoLeadById } from "@/lib/demo";

export async function POST(request: NextRequest) {
  const { leadId } = await request.json();

  if (isDemoMode()) {
    const lead = getDemoLeadById(leadId);
    if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    await new Promise((r) => setTimeout(r, 500 + Math.random() * 400));
    return NextResponse.json({ briefing: lead.relationship_summary });
  }

  const supabase = await createSupabaseServerClient();

  const [{ data: lead }, { data: activity }, { data: appointments }] = await Promise.all([
    supabase.from("leads").select("*").eq("id", leadId).single(),
    supabase.from("lead_activity")
      .select("type, title, detail, created_at")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(15),
    supabase.from("appointments")
      .select("title, status, scheduled_at, description")
      .eq("lead_id", leadId)
      .order("scheduled_at", { ascending: false })
      .limit(5),
  ]);

  if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

  const activityContext = (activity ?? [])
    .map(a => {
      const when = new Date(a.created_at).toLocaleDateString("en-IE", { day: "numeric", month: "short" });
      return `${when}: ${a.title}${a.detail ? ` — ${a.detail}` : ""}`;
    })
    .join("\n");

  const appointmentContext = (appointments ?? [])
    .map(a => {
      const when = new Date(a.scheduled_at).toLocaleDateString("en-IE", { day: "numeric", month: "short" });
      return `${when}: ${a.title ?? "Appointment"} (${a.status})${a.description ? ` — ${a.description}` : ""}`;
    })
    .join("\n");

  const client = getOpenAIClient();
  if (!client) return NextResponse.json({ error: "AI is not configured" }, { status: 503 });

  const completion = await client.chat.completions.create({
    model: "gpt-4o-mini",
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: `You are briefing a real estate agent before they contact a buyer. Write exactly like a colleague quickly updating them before walking into a meeting — conversational, direct, and specific to what you actually know.

Write 3 to 5 sentences as a single paragraph. Use the buyer's first name. Mention what they are looking for, where things stand, what happened at the last contact (if known), and one useful observation about what to do or say next.

Do not use bullet points. Do not use hedging language. Do not mention confidence levels. Only write what you can actually see in the data — if something is unknown, skip it rather than guessing.

Return only valid JSON: { "briefing": "Emma is actively looking for..." }`,
      },
      {
        role: "user",
        content: `Lead: ${lead.name}
Status: ${lead.status}
Property interest: ${lead.property || "Not specified"}
Budget: ${lead.budget || "Unknown"}
Timeline: ${lead.timeline || "Unknown"}
Financing: ${lead.financing || "Unknown"}
Motivation: ${lead.motivation || "Unknown"}
Notes: ${lead.notes || "None"}

Recent activity:
${activityContext || "No activity recorded yet"}

Appointments:
${appointmentContext || "No appointments on record"}`,
      },
    ],
  });

  let briefing = "";
  try {
    const parsed = JSON.parse(completion.choices[0].message.content ?? "{}");
    briefing = typeof parsed.briefing === "string" ? parsed.briefing.trim() : "";
  } catch {
    return NextResponse.json({ error: "AI returned invalid response" }, { status: 500 });
  }

  if (!briefing) return NextResponse.json({ error: "AI returned empty briefing" }, { status: 500 });

  await supabase.from("leads")
    .update({ relationship_summary: briefing })
    .eq("id", leadId);

  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    await trackLeadActivity(supabase, leadId, user.id, "summary_refreshed",
      "Briefing refreshed", "");
  }

  return NextResponse.json({ briefing });
}
