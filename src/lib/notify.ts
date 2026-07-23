import { SupabaseClient } from "@supabase/supabase-js";
import { getResendClient, EMAIL_FROM } from "./resend";
import { getTwilioClient, WHATSAPP_FROM } from "./twilio";

type NotificationType = "email" | "lead" | "appointment" | "ai" | "system";

const TYPE_EMOJI: Record<NotificationType, string> = {
  lead:        "👤",
  appointment: "📅",
  email:       "✉️",
  ai:          "✨",
  system:      "🔔",
};

function buildEmailHtml(title: string, body: string, link?: string, type?: NotificationType) {
  const emoji = TYPE_EMOJI[type ?? "system"];
  const linkHtml = link
    ? `<p style="margin-top:24px;"><a href="https://chipsen.nl${link}" style="display:inline-block;padding:10px 20px;background:#10B981;color:white;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">View in Chipsen →</a></p>`
    : "";

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <div style="max-width:520px;margin:40px auto;background:white;border-radius:16px;border:1px solid #E2E8F0;overflow:hidden;box-shadow:0 4px 16px rgba(15,23,42,.06);">
    <!-- Header -->
    <div style="background:linear-gradient(135deg,#10B981,#059669);padding:24px 32px;">
      <img src="https://chipsen.nl/favicon.png" alt="Chipsen" style="height:32px;margin-bottom:8px;" />
      <p style="margin:0;font-size:13px;color:rgba(255,255,255,.8);">Chipsen · EstateFlow</p>
    </div>
    <!-- Body -->
    <div style="padding:32px;">
      <p style="font-size:28px;margin:0 0 12px;">${emoji}</p>
      <h1 style="font-size:20px;font-weight:700;color:#0F172A;margin:0 0 12px;">${title}</h1>
      <p style="font-size:14px;color:#475569;line-height:1.7;margin:0 0 20px;">${body}</p>
      ${linkHtml}
    </div>
    <!-- Footer -->
    <div style="padding:20px 32px;border-top:1px solid #F1F5F9;background:#F8FAFC;">
      <p style="font-size:12px;color:#94A3B8;margin:0;">You're receiving this because email notifications are enabled in your Chipsen account. <a href="https://chipsen.nl/settings" style="color:#10B981;">Manage preferences</a></p>
    </div>
  </div>
</body>
</html>`;
}

export async function createNotification(
  supabase: SupabaseClient,
  userId: string,
  payload: {
    type: NotificationType;
    title: string;
    body?: string;
    link?: string;
  }
) {
  // 1. Always save to the in-app notifications table
  await supabase.from("notifications").insert({
    user_id: userId,
    type: payload.type,
    title: payload.title,
    body: payload.body ?? null,
    link: payload.link ?? null,
  });

  // 2. Check if email channel is enabled for this user
  try {
    const { data: profile } = await supabase
      .from("profiles")
      .select("notification_settings, name")
      .eq("id", userId)
      .single();

    const emailEnabled = profile?.notification_settings?.channels?.email !== false;
    if (!emailEnabled) return;

    // 3. Fetch user email from auth
    const { data: { user } } = await supabase.auth.getUser();
    const toEmail = user?.email;
    if (!toEmail) return;

    // 4. Send email via Resend
    const resend = getResendClient();
    if (!resend) return;
    await resend.emails.send({
      from: `Chipsen <${EMAIL_FROM}>`,
      to: toEmail,
      subject: `${payload.title} — Chipsen`,
      html: buildEmailHtml(
        payload.title,
        payload.body ?? "",
        payload.link,
        payload.type
      ),
    });
  } catch {
    // Never let email sending break the main notification flow
  }

  // 5. Send WhatsApp notification if enabled
  try {
    const { data: profile } = await supabase
      .from("profiles")
      .select("notification_settings, phone")
      .eq("id", userId)
      .single();

    const whatsappEnabled = profile?.notification_settings?.channels?.whatsapp === true;
    if (!whatsappEnabled) return;

    const phone = profile?.phone as string | null;
    if (!phone) return;

    // Format phone to WhatsApp format
    const stripped = phone.replace(/[\s\-().]/g, "");
    const toWhatsApp = stripped.startsWith("+")
      ? `whatsapp:${stripped}`
      : stripped.startsWith("00")
      ? `whatsapp:+${stripped.slice(2)}`
      : null;

    if (!toWhatsApp) return;

    const twilioClient = getTwilioClient();
    if (!twilioClient) return;

    const emoji = TYPE_EMOJI[payload.type] ?? "🔔";
    const waBody = `${emoji} *${payload.title}*\n${payload.body ?? ""}${payload.link ? `\n\n→ chipsen.nl${payload.link}` : ""}`;

    await twilioClient.messages.create({
      from: WHATSAPP_FROM,
      to: toWhatsApp,
      body: waBody,
    });
  } catch {
    // Never let WhatsApp sending break the main notification flow
  }
}
