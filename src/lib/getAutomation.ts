import { SupabaseClient } from "@supabase/supabase-js";

export type AutomationPrefs = {
  followupEmail: boolean;
  whatsappMissedCall: boolean;
  summarizeLeads: boolean;
  summarizeInbox: boolean;
  suggestBestAction: boolean;
  suggestFollowupTime: boolean;
  propertyDescriptions: boolean;
  socialMediaCaptions: boolean;
};

export const DEFAULT_AUTOMATION: AutomationPrefs = {
  followupEmail: true,
  whatsappMissedCall: true,
  summarizeLeads: true,
  summarizeInbox: true,
  suggestBestAction: true,
  suggestFollowupTime: true,
  propertyDescriptions: true,
  socialMediaCaptions: false,
};

export async function getAutomation(supabase: SupabaseClient, userId: string): Promise<AutomationPrefs> {
  const { data } = await supabase
    .from("profiles")
    .select("ai_automation")
    .eq("id", userId)
    .single();
  return { ...DEFAULT_AUTOMATION, ...(data?.ai_automation ?? {}) };
}
