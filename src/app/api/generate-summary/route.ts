import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { trackUsage } from "@/lib/trackUsage";
import { analyzeLeadService } from "@/lib/analyzeLeadService";
import { isDemoMode } from "@/lib/demo/config";
import { getDemoLeadById } from "@/lib/demo";

export async function POST(request: NextRequest) {
  const { leadId, force } = await request.json();

  if (isDemoMode()) {
    const lead = getDemoLeadById(leadId);
    if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    // Small artificial delay so "Regenerate" doesn't look suspiciously instant.
    await new Promise((r) => setTimeout(r, 500 + Math.random() * 400));
    return NextResponse.json({
      lead_score: lead.lead_score,
      lead_temperature: lead.lead_temperature,
      confidence: lead.confidence,
      conversion_probability: lead.conversion_probability,
      summary: lead.ai_summary,
      next_action: lead.next_action,
      follow_up_urgency: lead.follow_up_urgency,
      missing_fields: lead.missing_fields ?? [],
      skipped: !force,
    });
  }

  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  const result = await analyzeLeadService(supabase, leadId, user?.id, { force });

  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  if (user && !result.skipped) {
    await trackUsage(supabase, user.id, "summary");
  }

  return NextResponse.json({
    lead_score:            result.leadScore,
    lead_temperature:      result.temperature,
    confidence:            result.confidence,
    conversion_probability: result.conversionProbability,
    summary:               result.summary,
    next_action:           result.nextAction,
    follow_up_urgency:     result.followUpUrgency,
    missing_fields:        result.missingFields,
    skipped:               result.skipped ?? false,
  });
}
