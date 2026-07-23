import { createSupabaseServerClient } from "@/lib/supabase-server";
import { isDemoMode } from "@/lib/demo/config";
import { DEMO_AGENT } from "@/lib/demo";
import type { Profile } from "@/types";

/** The current signed-in user + their profile row, demo-aware. In Demo
 *  Mode there's no real auth — this always resolves to the fixed demo
 *  persona instead of null, so pages never fall back to "Unknown". */
export async function getCurrentUserProfile(): Promise<{
  user: { id: string; email?: string | null; user_metadata?: Record<string, unknown> } | null;
  profile: Profile | null;
}> {
  if (isDemoMode()) {
    return {
      user: { id: DEMO_AGENT.id, email: "alex@demo.chipsen.app", user_metadata: { name: DEMO_AGENT.name } },
      profile: {
        id: DEMO_AGENT.id,
        name: DEMO_AGENT.name,
        avatar_url: null,
        team_name: "Chipsen Realty",
        role: DEMO_AGENT.role,
        department: DEMO_AGENT.department,
        status: "online",
        phone: DEMO_AGENT.phone,
      },
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { user: null, profile: null };

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  return { user, profile: (profile as Profile) ?? null };
}
