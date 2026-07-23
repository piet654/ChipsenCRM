import { SupabaseClient } from "@supabase/supabase-js";

export type UsageType = "email" | "whatsapp" | "summary" | "property_description" | "message";

// Minutes saved per generation (rough estimates)
const MINUTES_SAVED: Record<UsageType, number> = {
  email: 12,
  whatsapp: 4,
  summary: 8,
  property_description: 10,
  message: 6,
};

export async function trackUsage(supabase: SupabaseClient, userId: string, type: UsageType) {
  try { await supabase.from("ai_usage").insert({ user_id: userId, type }); } catch {}
}

export function calcHoursSaved(rows: { type: string }[]): number {
  const minutes = rows.reduce((sum, r) => {
    return sum + (MINUTES_SAVED[r.type as UsageType] ?? 5);
  }, 0);
  return Math.round((minutes / 60) * 10) / 10; // 1 decimal
}
