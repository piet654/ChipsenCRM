import { google } from "googleapis";
import { createSupabaseServerClient } from "./supabase-server";

const REDIRECT_URI =
  process.env.NEXT_PUBLIC_APP_URL
    ? `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/gmail/callback`
    : "http://localhost:3000/api/auth/gmail/callback";

export function createOAuth2Client() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    REDIRECT_URI
  );
}

export async function getGmailClient() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { data: profile } = await supabase
    .from("profiles")
    .select("gmail_access_token, gmail_refresh_token, gmail_token_expiry")
    .eq("id", user.id)
    .single();

  if (!profile?.gmail_refresh_token) throw new Error("Gmail not connected");

  const oauth2Client = createOAuth2Client();
  oauth2Client.setCredentials({
    access_token: profile.gmail_access_token,
    refresh_token: profile.gmail_refresh_token,
    expiry_date: profile.gmail_token_expiry ?? undefined,
  });

  // Persist refreshed tokens automatically
  oauth2Client.on("tokens", async (tokens) => {
    const updates: Record<string, unknown> = {};
    if (tokens.access_token) updates.gmail_access_token = tokens.access_token;
    if (tokens.expiry_date) updates.gmail_token_expiry = tokens.expiry_date;
    if (Object.keys(updates).length) {
      await supabase.from("profiles").update(updates).eq("id", user.id);
    }
  });

  return {
    gmail: google.gmail({ version: "v1", auth: oauth2Client }),
    userId: user.id,
    supabase,
  };
}

// ── Message parsing helpers ───────────────────────────────────────────────────

function decodeBase64(data: string) {
  return Buffer.from(data.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf-8");
}

function getHeader(headers: { name: string; value: string }[], name: string) {
  return headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? "";
}

function extractBody(payload: any): { html: string; text: string } {
  if (!payload) return { html: "", text: "" };

  if (payload.mimeType === "text/html" && payload.body?.data) {
    return { html: decodeBase64(payload.body.data), text: "" };
  }
  if (payload.mimeType === "text/plain" && payload.body?.data) {
    return { html: "", text: decodeBase64(payload.body.data) };
  }

  if (payload.parts) {
    let html = "";
    let text = "";
    for (const part of payload.parts) {
      const result = extractBody(part);
      if (result.html) html = result.html;
      if (result.text) text = result.text;
    }
    return { html, text };
  }

  return { html: "", text: "" };
}

export function parseMessage(msg: any) {
  const headers = msg.payload?.headers ?? [];
  const { html, text } = extractBody(msg.payload);
  return {
    id: msg.id,
    threadId: msg.threadId,
    subject: getHeader(headers, "Subject"),
    from: getHeader(headers, "From"),
    to: getHeader(headers, "To"),
    date: getHeader(headers, "Date"),
    snippet: msg.snippet ?? "",
    body: html || text.replace(/\n/g, "<br>"),
    isHtml: !!html,
    labelIds: msg.labelIds ?? [],
    unread: (msg.labelIds ?? []).includes("UNREAD"),
  };
}
