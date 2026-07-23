import { createSupabaseServerClient } from "@/lib/supabase-server";
import { isDemoMode } from "@/lib/demo/config";
import { getDemoLeadActivity } from "@/lib/demo";
import type { LeadActivity } from "@/types";

export async function getLeadActivity(leadId: string, limit = 60): Promise<LeadActivity[]> {
  if (isDemoMode()) return getDemoLeadActivity(leadId).slice(0, limit);

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("lead_activity")
    .select("id, type, title, detail, created_at")
    .eq("lead_id", leadId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as LeadActivity[];
}
