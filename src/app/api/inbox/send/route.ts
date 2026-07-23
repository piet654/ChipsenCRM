import { NextRequest, NextResponse } from "next/server";
import { getGmailClient } from "@/lib/gmail";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { trackLeadActivity } from "@/lib/trackLeadActivity";

export async function POST(request: NextRequest) {
  try {
    const { to, subject, body, threadId, inReplyTo } = await request.json();
    const { gmail, userId, supabase } = await getGmailClient();

    // Build RFC 2822 email
    const lines = [
      `To: ${to}`,
      `Subject: ${inReplyTo ? `Re: ${subject}` : subject}`,
      "Content-Type: text/plain; charset=utf-8",
      "MIME-Version: 1.0",
    ];
    if (inReplyTo) {
      lines.push(`In-Reply-To: ${inReplyTo}`);
      lines.push(`References: ${inReplyTo}`);
    }
    lines.push("", body);

    const raw = Buffer.from(lines.join("\r\n"))
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    await gmail.users.messages.send({
      userId: "me",
      requestBody: { raw, threadId: threadId ?? undefined },
    });

    // Link email to a lead by recipient email and log the activity
    try {
      const recipientEmail = (to as string).replace(/.*<(.+)>/, "$1").trim().toLowerCase();
      const { data: lead } = await supabase
        .from("leads")
        .select("id, name")
        .ilike("email", recipientEmail)
        .maybeSingle();

      if (lead) {
        await trackLeadActivity(
          supabase,
          lead.id,
          userId,
          "email_sent",
          `Email sent to ${lead.name}`,
          subject ? `Subject: ${subject}` : undefined
        );
      }
    } catch {
      // Never break the send flow if activity tracking fails
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Gmail send error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
