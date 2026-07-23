import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { isDemoMode } from "@/lib/demo/config";
import { DEMO_AGENTS, DEMO_AGENT } from "@/lib/demo";

export async function GET() {
  if (isDemoMode()) {
    return NextResponse.json({
      members: DEMO_AGENTS.map((a) => ({
        id: a.id, name: a.name, avatar_url: null, role: a.role, department: a.department,
        status: a.status, last_active: new Date().toISOString(), is_active: true, phone: a.phone,
      })),
      currentUserId: DEMO_AGENT.id,
    });
  }

  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ members: [], currentUserId: "" });

  // Fetch all profiles that are not explicitly deactivated
  const { data, error } = await supabase
    .from("profiles")
    .select("id, name, avatar_url, role, department, status, last_active, is_active, phone")
    .or("is_active.is.null,is_active.eq.true")
    .order("name", { nullsFirst: false });

  if (error) {
    console.error("Team members error:", error.message);
    return NextResponse.json({ members: [], currentUserId: user.id, error: error.message });
  }

  // Always include the current user even if not in results
  const members = data ?? [];
  const hasCurrentUser = members.some(m => m.id === user.id);

  if (!hasCurrentUser) {
    // Fetch just the current user's profile as fallback
    const { data: selfProfile } = await supabase
      .from("profiles")
      .select("id, name, avatar_url, role, department, status, last_active, is_active, phone")
      .eq("id", user.id)
      .single();

    if (selfProfile) members.unshift(selfProfile);
  }

  return NextResponse.json({ members, currentUserId: user.id });
}

export async function POST(request: NextRequest) {
  if (isDemoMode()) return NextResponse.json({ success: true });

  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { id, ...fields } = body as { id: string; [key: string]: unknown };

  const allowed = ["role", "department", "status", "is_active", "phone", "name"];
  const update: Record<string, unknown> = {};
  for (const key of allowed) {
    if (key in fields) update[key] = fields[key];
  }

  const { error } = await supabase.from("profiles").update(update).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ success: true });
}
