import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { isDemoMode } from "@/lib/demo/config";
import { DEMO_TEAMMATES, DEMO_AGENT } from "@/lib/demo";

export async function GET() {
  if (isDemoMode()) {
    const now = Date.now();
    const activity = [
      { id: "demo-activity-1", user_id: DEMO_AGENT.id, action: "status_changed", object_type: "lead", object_id: "demo-lead-003", object_name: "moved a lead to Won", created_at: new Date(now - 2 * 3600000).toISOString() },
      { id: "demo-activity-2", user_id: DEMO_TEAMMATES[0].id, action: "created", object_type: "lead", object_id: "demo-lead-010", object_name: "added a new lead", created_at: new Date(now - 5 * 3600000).toISOString() },
      { id: "demo-activity-3", user_id: DEMO_TEAMMATES[1].id, action: "completed", object_type: "appointment", object_id: "demo-appt-004", object_name: "completed a viewing", created_at: new Date(now - 26 * 3600000).toISOString() },
      { id: "demo-activity-4", user_id: DEMO_AGENT.id, action: "generated", object_type: "followup", object_id: "demo-lead-007", object_name: "generated a follow-up draft", created_at: new Date(now - 30 * 3600000).toISOString() },
    ];
    return NextResponse.json({ activity });
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ activity: [] });

  const { data } = await supabase
    .from("team_activity")
    .select("id, user_id, action, object_type, object_id, object_name, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  return NextResponse.json({ activity: data ?? [] });
}
