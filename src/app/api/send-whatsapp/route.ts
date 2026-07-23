import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getOpenAIClient } from "@/lib/openai";
import { getTwilioClient, WHATSAPP_FROM } from "@/lib/twilio";
import { isDemoMode } from "@/lib/demo/config";
import { getDemoLeadById } from "@/lib/demo";

function formatWhatsAppNumber(raw: string): string | null {
  // Strip everything except digits and leading +
  const stripped = raw.replace(/[\s\-().]/g, "");

  if (stripped.startsWith("+")) return `whatsapp:${stripped}`;
  if (stripped.startsWith("00")) return `whatsapp:+${stripped.slice(2)}`;

  // Local format without country code — can't safely guess country
  return null;
}

export async function POST(request: NextRequest) {
  const { leadId, message: preWrittenMessage } = await request.json();

  if (isDemoMode()) {
    const lead = getDemoLeadById(leadId);
    if (!lead) return NextResponse.json({ error: "Lead not found" });
    await new Promise((r) => setTimeout(r, 400 + Math.random() * 300));
    return NextResponse.json({ success: true, message: preWrittenMessage || lead.whatsapp_follow_up });
  }

  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: lead, error } = await supabase
    .from("leads")
    .select("*")
    .eq("id", leadId)
    .single();

  if (error || !lead) {
    return NextResponse.json({ error: "Lead not found" });
  }

  if (!lead.phone) {
    return NextResponse.json({ error: "This lead has no phone number on file" });
  }

  const toNumber = formatWhatsAppNumber(lead.phone);
  if (!toNumber) {
    return NextResponse.json({
      error:
        "Phone number must be in international format (e.g. +31612345678). Update the lead's phone and try again.",
    });
  }

  const { data: agentProfile } = user
    ? await supabase.from("profiles").select("name").eq("id", user.id).single()
    : { data: null };

  const agentName =
    agentProfile?.name ??
    user?.user_metadata?.name ??
    user?.email ??
    "Your Agent";

  let message = preWrittenMessage as string | undefined;

  if (!message) {
    const client = getOpenAIClient();
    if (!client) return NextResponse.json({ error: "AI is not configured" });

    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are a professional real estate agent sending a short, personal WhatsApp message to a lead.

Write a warm, concise message that:
- Feels personal and human, not corporate or templated
- References something specific about their interest (property, budget, timeline) if known
- Has a clear, soft call-to-action (reply to chat, schedule a call, etc.)
- Closes with the agent's first name only — no formal sign-offs
- Is appropriate for WhatsApp: conversational, 3-5 short sentences max
- May include 1-2 relevant emojis if natural

Return only the message text, no quotes, no extra formatting.`,
        },
        {
          role: "user",
          content: `Lead Name: ${lead.name}
Property Interest: ${lead.property || "Not specified"}
Budget: ${lead.budget || "Not specified"}
Timeline: ${lead.timeline || "Not specified"}
Current Status: ${lead.status || "new"}
Lead Temperature: ${lead.temperature || "Not specified"}
Next Recommended Action: ${lead.next_action || "None"}
Agent Name: ${agentName}

Write the WhatsApp message now.`,
        },
      ],
    });
    message = completion.choices[0].message.content ?? "";
  }

  try {
    const twilioClient = getTwilioClient();
    if (!twilioClient) {
      return NextResponse.json({ error: "WhatsApp is not configured" });
    }
    await twilioClient.messages.create({
      from: WHATSAPP_FROM,
      to: toNumber,
      body: message,
    });
  } catch (sendError) {
    return NextResponse.json({
      error:
        sendError instanceof Error ? sendError.message : "Failed to send WhatsApp message",
    });
  }

  return NextResponse.json({ success: true, message });
}
