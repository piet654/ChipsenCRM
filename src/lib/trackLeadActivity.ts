import { SupabaseClient } from "@supabase/supabase-js";

export type LeadActivityType =
  | "created"
  | "status_changed"
  | "note_added"
  | "appointment"
  | "email_sent"
  | "whatsapp_sent"
  | "followup_generated"
  | "summary_refreshed"
  | "field_updated"
  | "call_logged";

export async function trackLeadActivity(
  supabase: SupabaseClient,
  leadId: string,
  userId: string | null,
  type: LeadActivityType,
  title: string,
  detail?: string
) {
  try {
    await supabase.from("lead_activity").insert({
      lead_id: leadId,
      user_id: userId,
      type,
      title,
      detail: detail ?? null,
    });
  } catch {
    // Never let activity tracking break the main flow
  }
}
