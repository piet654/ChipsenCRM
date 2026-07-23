import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { generateFollowupForLead } from "@/lib/generateFollowup";
import { isDemoMode } from "@/lib/demo/config";
import { getDemoLeadById } from "@/lib/demo";

export async function POST(request: NextRequest) {
  const { leadId } = await request.json();

  if (isDemoMode()) {
    const lead = getDemoLeadById(leadId);
    if (!lead) return NextResponse.json({ error: "Lead not found" });
    await new Promise((r) => setTimeout(r, 500 + Math.random() * 400));
    return NextResponse.json({
      message: lead.follow_up_message,
      whatsappMessage: lead.whatsapp_follow_up,
    });
  }

  const supabase = await createSupabaseServerClient();

  const result = await generateFollowupForLead(leadId, supabase);

  if (!result) {
    return NextResponse.json({ error: "Lead not found" });
  }

  return NextResponse.json({ message: result.emailMessage, whatsappMessage: result.whatsappMessage });
}
