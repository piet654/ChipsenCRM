import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { trackLeadActivity } from "@/lib/trackLeadActivity";
import { analyzeLeadService } from "@/lib/analyzeLeadService";
import { isDemoMode } from "@/lib/demo/config";

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();

  const {
    name, phone, email, property, budget,
    timeline, financing, motivation, status,
    agentName: clientAgentName,
  } = await request.json();

  if (isDemoMode()) {
    // Demo Mode has no real database — fabricate a plausible created lead
    // so the UI behaves exactly as it would on a real insert. Nothing is
    // persisted server-side; it resets on the next page load/refresh.
    return NextResponse.json({
      success: true,
      id: `demo-created-${Date.now()}`,
    });
  }

  let agentName = clientAgentName || "";
  if (!agentName) {
    const { data: { user } } = await supabase.auth.getUser();
    const { data: profile } = await supabase
      .from("profiles").select("name").eq("id", user?.id).single();
    agentName = profile?.name ?? user?.user_metadata?.name ?? user?.email ?? "Unknown";
  }

  // Step 1: Create the lead — always fast, never blocked by AI
  const { data, error } = await supabase
    .from("leads")
    .insert([{ name, phone, email, property, budget, timeline, financing, motivation, agent: agentName, status: status || "new" }])
    .select()
    .single();

  if (error || !data) {
    return NextResponse.json({ error }, { status: 500 });
  }

  const { data: { user } } = await supabase.auth.getUser();

  await trackLeadActivity(supabase, data.id, user?.id ?? null, "created",
    "Lead created", `${data.name} was added to the CRM`);

  // Step 2: Analyze through the same pipeline as every other entry point
  // Uses the same prompt, model, temperature, and context builder as manual rescoring.
  analyzeLeadService(supabase, data.id, user?.id ?? undefined)
    .then(result => {
      if (result.error) console.error("[new-lead] Analysis failed:", result.error);
    })
    .catch(err => console.error("[new-lead] Analysis threw:", err));

  return NextResponse.json({ success: true, id: data.id });
}
