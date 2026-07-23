import { createSupabaseServerClient } from "@/lib/supabase-server";
import { isDemoMode } from "@/lib/demo/config";
import { getDemoLeads, getDemoLeadById } from "@/lib/demo";
import type { Lead } from "@/types";

export async function getLeads(): Promise<Lead[]> {
  if (isDemoMode()) return getDemoLeads();

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .order("lead_score", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Lead[];
}

export async function getLeadById(id: string): Promise<Lead | null> {
  if (isDemoMode()) return getDemoLeadById(id);

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("leads").select("*").eq("id", id).single();
  return (data as Lead) ?? null;
}
