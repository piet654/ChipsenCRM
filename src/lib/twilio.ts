import twilio from "twilio";

// WhatsApp sender — either the Twilio sandbox number
// (whatsapp:+14155238886) while testing, or your own approved
// WhatsApp Business number once you have Meta's approval.
export const WHATSAPP_FROM =
  process.env.TWILIO_WHATSAPP_FROM ?? "whatsapp:+14155238886";

let client: ReturnType<typeof twilio> | null | undefined;

/** Lazily constructs the Twilio client. Returns null if credentials are
 *  missing instead of throwing, so importing this module never crashes
 *  the app when Twilio isn't configured (e.g. Demo Mode). */
export function getTwilioClient() {
  if (client !== undefined) return client;

  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  client = sid && token ? twilio(sid, token) : null;
  return client;
}
