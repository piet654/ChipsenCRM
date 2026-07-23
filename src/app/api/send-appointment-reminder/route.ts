import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getOpenAIClient } from "@/lib/openai";
import { getResendClient, EMAIL_FROM } from "@/lib/resend";
import { isDemoMode } from "@/lib/demo/config";
import { getDemoAppointments, getDemoLeadById } from "@/lib/demo";

export async function POST(request: NextRequest) {
  const { appointmentId, message: preWrittenMessage } = await request.json();

  if (isDemoMode()) {
    const appointment = getDemoAppointments().find((a) => a.id === appointmentId);
    const lead = appointment?.lead_id ? getDemoLeadById(appointment.lead_id) : null;
    if (!appointment || !lead) return NextResponse.json({ error: "Appointment not found" });
    await new Promise((r) => setTimeout(r, 400 + Math.random() * 300));
    return NextResponse.json({ success: true, message: preWrittenMessage || lead.follow_up_message });
  }

  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const agentEmail = user?.email ?? null;

  const { data: agentProfile } = user
    ? await supabase
        .from("profiles")
        .select("name, email_style_example")
        .eq("id", user.id)
        .single()
    : { data: null };

  const agentDisplayName =
    agentProfile?.name ??
    user?.user_metadata?.name ??
    user?.email ??
    "Your Agent";

  const emailStyleExample = agentProfile?.email_style_example ?? null;

  const { data: appointment, error } = await supabase
    .from("appointments")
    .select("*, leads(*)")
    .eq("id", appointmentId)
    .single();

  if (error || !appointment) {
    return NextResponse.json({ error: "Appointment not found" });
  }

  const lead = appointment.leads;

  if (!lead?.email) {
    return NextResponse.json({ error: "This lead has no email address on file" });
  }

  const appointmentDate = new Date(appointment.scheduled_at).toLocaleString("en-IE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });

  let message = preWrittenMessage as string | undefined;

  if (!message) {
    const client = getOpenAIClient();
    if (!client) return NextResponse.json({ error: "AI is not configured" });

    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are a professional real estate agent writing a short, friendly appointment reminder email to a lead.

Write a warm, concise email that:
- Confirms the upcoming appointment date, time, and location (if given)
- Briefly reminds them what the appointment is for, referencing the property or their stated interest if known
- Reassures them they're still front of mind and invites them to reply with any questions or to reschedule if needed
- Closes with a professional sign-off using the agent's name

Keep it short — 2-3 short paragraphs, under 150 words. Do not invent facts not provided. Return only the email body text, no subject line, no markdown.${emailStyleExample ? `\n\nHere is an example email this agent has written. Match their tone, style, and sign-off:\n\n--- EXAMPLE ---\n${emailStyleExample}\n--- END EXAMPLE ---` : ""}`,
        },
        {
          role: "user",
          content: `Lead Name: ${lead.name}
Appointment Title: ${appointment.title}
Date/Time: ${appointmentDate}
Location: ${appointment.location || "Not specified"}
Property of Interest: ${lead.property || "Not specified"}
Appointment Notes: ${appointment.notes || "None"}
Agent Name: ${appointment.agent || lead.agent || "The Team"}

Write the reminder email now.`,
        },
      ],
    });
    message = completion.choices[0].message.content ?? "";
  }

  try {
    const resend = getResendClient();
    if (!resend) {
      return NextResponse.json({ error: "Email is not configured" });
    }
    await resend.emails.send({
      // "from" must be a verified domain — can't use the agent's personal
      // email directly or it gets spam-blocked. Instead: show the agent's
      // name in the display name and set replyTo so leads reply directly
      // to the agent's inbox, which is what HubSpot/Salesforce etc. do.
      from: `${agentDisplayName} via Chipsen EstatFlow <${EMAIL_FROM}>`,
      replyTo: agentEmail ?? EMAIL_FROM,
      to: lead.email,
      subject: `Reminder: ${appointment.title} on ${appointmentDate}`,
      text: message,
    });
  } catch (sendError) {
    return NextResponse.json({
      error: sendError instanceof Error ? sendError.message : "Failed to send email",
    });
  }

  await supabase
    .from("appointments")
    .update({ reminder_sent_at: new Date().toISOString() })
    .eq("id", appointmentId);

  return NextResponse.json({ success: true, message });
}
