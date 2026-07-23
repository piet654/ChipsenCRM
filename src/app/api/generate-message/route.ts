import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getOpenAIClient } from "@/lib/openai";
import { isDemoMode } from "@/lib/demo/config";
import { getDemoLeadById, getDemoAppointments } from "@/lib/demo";

export async function POST(request: NextRequest) {
  const { type, leadId, appointmentId } = await request.json();

  if (isDemoMode()) {
    await new Promise((r) => setTimeout(r, 500 + Math.random() * 400));
    if (type === "whatsapp") {
      const lead = getDemoLeadById(leadId);
      if (!lead) return NextResponse.json({ error: "Lead not found" });
      return NextResponse.json({ message: lead.whatsapp_follow_up });
    }
    if (type === "email") {
      const appointment = getDemoAppointments().find((a) => a.id === appointmentId);
      const lead = appointment?.lead_id ? getDemoLeadById(appointment.lead_id) : null;
      if (!appointment || !lead) return NextResponse.json({ error: "Appointment not found" });
      return NextResponse.json({ message: lead.follow_up_message });
    }
    return NextResponse.json({ error: "Invalid message type" });
  }

  const supabase = await createSupabaseServerClient();

  const { data: { user } } = await supabase.auth.getUser();

  const { data: agentProfile } = user
    ? await supabase
        .from("profiles")
        .select("name, email_style_example, whatsapp_style_example")
        .eq("id", user.id)
        .single()
    : { data: null };

  const agentName =
    agentProfile?.name ?? user?.user_metadata?.name ?? user?.email ?? "Your Agent";
  const emailStyleExample = agentProfile?.email_style_example ?? null;
  const whatsappStyleExample = agentProfile?.whatsapp_style_example ?? null;

  const client = getOpenAIClient();
  if (!client) return NextResponse.json({ error: "AI is not configured" });

  let contextText = "";

  if (type === "whatsapp") {
    const { data: lead } = await supabase
      .from("leads")
      .select("*")
      .eq("id", leadId)
      .single();

    if (!lead) return NextResponse.json({ error: "Lead not found" });

    contextText = `Lead Name: ${lead.name}
Property Interest: ${lead.property || "Not specified"}
Budget: ${lead.budget || "Not specified"}
Timeline: ${lead.timeline || "Not specified"}
Current Status: ${lead.status || "new"}
Lead Temperature: ${lead.temperature || "Not specified"}
Next Recommended Action: ${lead.next_action || "None"}
Agent Name: ${agentName}`;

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
- Closes with the agent's first name only
- Is appropriate for WhatsApp: conversational, 3-5 short sentences max
- May include 1-2 relevant emojis if natural

Return only the message text, no quotes, no extra formatting.${whatsappStyleExample ? `\n\nHere is an example WhatsApp message this agent has written. Match this exact style, tone, emoji usage, and sign-off:\n\n${whatsappStyleExample}` : ""}`,
        },
        { role: "user", content: contextText },
      ],
    });

    return NextResponse.json({ message: completion.choices[0].message.content ?? "" });
  }

  if (type === "email") {
    const { data: appointment } = await supabase
      .from("appointments")
      .select("*, leads(*)")
      .eq("id", appointmentId)
      .single();

    if (!appointment) return NextResponse.json({ error: "Appointment not found" });

    const lead = appointment.leads;
    const appointmentDate = new Date(appointment.scheduled_at).toLocaleString("en-IE", {
      weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit",
    });

    contextText = `Lead Name: ${lead.name}
Appointment Title: ${appointment.title}
Date/Time: ${appointmentDate}
Location: ${appointment.location || "Not specified"}
Property of Interest: ${lead.property || "Not specified"}
Appointment Notes: ${appointment.notes || "None"}
Agent Name: ${agentName}`;

    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are a professional real estate agent writing a short, friendly appointment reminder email to a lead.

Write a warm, concise email that:
- Confirms the upcoming appointment date, time, and location (if given)
- Briefly reminds them what the appointment is for
- Invites them to reply with any questions or to reschedule if needed
- Closes with a professional sign-off using the agent's name

Keep it short — 2-3 short paragraphs, under 150 words. Return only the email body text, no subject line, no markdown.${emailStyleExample ? `\n\nHere is an example email this agent has written. Match their tone and sign-off style:\n\n--- EXAMPLE ---\n${emailStyleExample}\n--- END EXAMPLE ---` : ""}`,
        },
        { role: "user", content: contextText },
      ],
    });

    return NextResponse.json({ message: completion.choices[0].message.content ?? "" });
  }

  return NextResponse.json({ error: "Invalid message type" });
}
