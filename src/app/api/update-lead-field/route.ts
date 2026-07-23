import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { generateFollowupForLead } from "@/lib/generateFollowup";
import { createNotification } from "@/lib/notify";
import { trackLeadActivity } from "@/lib/trackLeadActivity";

const STATUS_LABELS: Record<string, string> = {
  new: "New", contacted: "Contacted", "appointment booked": "Appointment Booked",
  won: "Won", lost: "Lost",
};

const FIELD_LABELS: Record<string, string> = {
  phone: "Phone", email: "Email", property: "Property interest",
  budget: "Budget", timeline: "Timeline", financing: "Financing",
  motivation: "Motivation", notes: "Notes", agent: "Lead owner",
  lead_source: "Source",
};

export async function POST(request: NextRequest) {
  const { leadId, field, value } = await request.json();
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  const updates: Record<string, unknown> = { [field]: value };
  await supabase.from("leads").update(updates).eq("id", leadId);

  // Track field update activity
  if (field === "notes") {
    await trackLeadActivity(supabase, leadId, user?.id ?? null, "note_added",
      "Note updated", value?.slice(0, 120) || "Note cleared");
  } else if (field === "status") {
    await trackLeadActivity(supabase, leadId, user?.id ?? null, "status_changed",
      `Status changed to ${STATUS_LABELS[value] ?? value}`, `Lead moved to ${STATUS_LABELS[value] ?? value}`);
  } else if (FIELD_LABELS[field]) {
    await trackLeadActivity(supabase, leadId, user?.id ?? null, "field_updated",
      `${FIELD_LABELS[field]} updated`, String(value || "").slice(0, 120));
  }

  // ── Status-triggered automation ───────────────────────────────────────────
  if (field === "status") {
    if (value === "contacted") {
      const { data: lead } = await supabase
        .from("leads").select("last_contact_date").eq("id", leadId).single();
      if (!lead?.last_contact_date) {
        await supabase.from("leads")
          .update({ last_contact_date: new Date().toISOString().slice(0, 10) })
          .eq("id", leadId);
      }
    }

    if (value === "won") {
      await generateFollowupForLead(leadId, supabase).catch(() => {});
      const { data: lead } = await supabase.from("leads").select("name").eq("id", leadId).single();
      if (user && lead) {
        await createNotification(supabase, user.id, {
          type: "lead", title: "Deal won 🎉",
          body: `${lead.name} has been marked as Won. A follow-up draft has been generated.`,
          link: `/leads/${leadId}`,
        });
      }
    }

    if (value === "lost") {
      const { data: lead } = await supabase.from("leads").select("name").eq("id", leadId).single();
      if (user && lead) {
        await createNotification(supabase, user.id, {
          type: "lead", title: "Lead marked as lost",
          body: `${lead.name} has been moved to Lost.`,
          link: `/leads/${leadId}`,
        });
      }
    }
  }

  return NextResponse.json({ success: true });
}
