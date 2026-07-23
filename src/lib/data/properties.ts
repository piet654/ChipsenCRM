import { createSupabaseServerClient } from "@/lib/supabase-server";
import { isDemoMode } from "@/lib/demo/config";
import { getDemoProperties } from "@/lib/demo";
import type { Property } from "@/types";

export async function getProperties(): Promise<Property[]> {
  if (isDemoMode()) return getDemoProperties();

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("properties")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Property[];
}
