import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { generateFollowupForLead } from "@/lib/generateFollowup";
import { getAutomation } from "@/lib/getAutomation";
import { createNotification } from "@/lib/notify";

export async function POST(request: NextRequest) {
  const { appointmentId, ...fields } = await request.json();
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  const allowedFields = ["title", "scheduled_at", "duration_minutes", "location", "notes", "status"];
  const update: Record<string, unknown> = {};
  for (const key of allowedFields) {
    if (key in fields) update[key] = fields[key];
  }

  // Fetch current appointment before update to know the type
  const { data: before } = await supabase
    .from("appointments")
    .select("lead_id, title, status")
    .eq("id", appointmentId)
    .single();

  const { data: updatedAppointment, error } = await supabase
    .from("appointments")
    .update(update)
    .eq("id", appointmentId)
    .select("lead_id, status, title")
    .single();

  if (error) return NextResponse.json({ error: error.message });

  const leadId = updatedAppointment?.lead_id;
  const justCompleted = updatedAppointment?.status === "completed" && before?.status !== "completed";

  if (justCompleted && leadId) {
    // Always update last_contact_date
    await supabase.from("leads").update({ last_contact_date: new Date().toISOString().slice(0, 10) }).eq("id", leadId);

    if (user) {
      const automation = await getAutomation(supabase, user.id);
      const isViewing = (updatedAppointment.title ?? "").toLowerCase().includes("viewing") ||
                        (updatedAppointment.title ?? "").toLowerCase().includes("property");

      // Auto generate follow-up email after a viewing
      if (automation.followupEmail && isViewing) {
        await generateFollowupForLead(leadId, supabase).catch(() => {});
        await createNotification(supabase, user.id, {
          type: "ai",
          title: "Follow-up draft ready ✨",
          body: "A follow-up email and WhatsApp message were auto-generated after the viewing.",
          link: `/leads/${leadId}`,
        });
      }

      // Auto-summarize the lead after any completed appointment
      if (automation.summarizeLeads) {
        const { data: lead } = await supabase.from("leads").select("*").eq("id", leadId).single();
        if (lead) {
          // Fire-and-forget summary update via internal helper
          fetch(`${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/api/generate-summary`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ leadId }),
          }).catch(() => {});
        }
      }
    }
  }

  return NextResponse.json({ success: true });
}
