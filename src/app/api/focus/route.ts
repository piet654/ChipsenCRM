import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { refreshUserFocus } from "@/lib/focusEngine";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ items: [] });

  await refreshUserFocus(supabase, user.id);

  const now = new Date().toISOString();

  const { data } = await supabase
    .from("focus_items")
    .select("*, leads(id, name, phone, email, status, lead_score, follow_up_message, whatsapp_follow_up)")
    .eq("user_id", user.id)
    .is("resolved_at", null)
    .or(`snoozed_until.is.null,snoozed_until.lt.${now}`) // exclude snoozed items
    .order("priority", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(5); // max 5 — intentionally opinionated

  const items = data ?? [];

  // Positive reinforcement — if nothing needs attention, show a coach card
  if (items.length === 0) {
    // Check if recent viewings were followed up well
    const { data: recentActivity } = await supabase
      .from("lead_activity")
      .select("type, created_at")
      .eq("user_id", user.id)
      .in("type", ["followup_generated", "email_sent", "appointment"])
      .gte("created_at", new Date(Date.now() - 7 * 86400000).toISOString())
      .limit(10);

    const recentActions = recentActivity?.length ?? 0;
    const positiveMessage = recentActions >= 3
      ? { title: "You're in a good place.", body: "All recent leads have been followed up, and there are no urgent actions waiting right now. Chipsen will let you know when something deserves your attention.", type: "momentum" }
      : { title: "Everything important is under control.", body: "Enjoy the breathing room — Chipsen will let you know when something deserves your attention.", type: "clear" };

    return NextResponse.json({ items: [], positive: positiveMessage });
  }

  return NextResponse.json({ items });
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id, action, reason, snoozeUntil } = await request.json();

  if (action === "done") {
    await supabase.from("focus_items")
      .update({ resolved_at: new Date().toISOString() })
      .eq("id", id).eq("user_id", user.id);
    return NextResponse.json({ success: true });
  }

  if (action === "snooze" && snoozeUntil) {
    await supabase.from("focus_items")
      .update({ snoozed_until: snoozeUntil })
      .eq("id", id).eq("user_id", user.id);
    return NextResponse.json({ success: true });
  }

  if (action === "dismiss") {
    await supabase.from("focus_items")
      .update({ resolved_at: new Date().toISOString(), dismiss_reason: reason ?? null })
      .eq("id", id).eq("user_id", user.id);
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
