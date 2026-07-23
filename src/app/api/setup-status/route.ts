import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [{ data: profile }, { data: leads }] = await Promise.all([
    supabase.from("profiles").select("gmail_email").eq("id", user.id).single(),
    supabase.from("leads").select("id, lead_score").eq("user_id", user.id),
  ]);

  const allLeads = leads ?? [];
  const leadCount = allLeads.length;
  const hasAnalysis = allLeads.some(l => l.lead_score != null);
  const unscoredLeadIds = allLeads.filter(l => l.lead_score == null).map(l => l.id);

  return NextResponse.json({
    gmailConnected: !!profile?.gmail_email,
    leadCount,
    hasAnalysis,
    unscoredLeadIds,
  });
}
