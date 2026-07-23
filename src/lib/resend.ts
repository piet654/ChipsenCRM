import { Resend } from "resend";

export const EMAIL_FROM = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";

let client: Resend | null | undefined;

/** Lazily constructs the Resend client. Returns null if no API key is
 *  configured instead of throwing, so importing this module never crashes
 *  the app when Resend isn't configured (e.g. Demo Mode). */
export function getResendClient(): Resend | null {
  if (client !== undefined) return client;

  const apiKey = process.env.RESEND_API_KEY;
  client = apiKey ? new Resend(apiKey) : null;
  return client;
}
