import { NextRequest, NextResponse } from "next/server";
import { getGmailClient } from "@/lib/gmail";
import { sanitizeSearch, sanitizeEnum } from "@/lib/sanitize";

export async function GET(request: NextRequest) {
  try {
    const { gmail } = await getGmailClient();
    const tab = sanitizeEnum(
      request.nextUrl.searchParams.get("tab"),
      ["all", "unread", "starred", "mentions", "sent"]
    ) || "all";
    const q = sanitizeSearch(request.nextUrl.searchParams.get("q") ?? "");

    // Build Gmail query
    let query = q || "";
    if (tab === "unread") query = `is:unread ${query}`.trim();
    else if (tab === "starred") query = `is:starred ${query}`.trim();
    else if (tab === "mentions") query = `to:me ${query}`.trim();

    const labelIds =
      tab === "sent"
        ? ["SENT"]
        : ["INBOX"];

    const listRes = await gmail.users.threads.list({
      userId: "me",
      maxResults: 30,
      q: query || undefined,
      labelIds,
    });

    const threads = listRes.data.threads ?? [];
    if (threads.length === 0) return NextResponse.json({ threads: [] });

    // Fetch metadata for each thread (just headers + snippet, fast)
    const threadDetails = await Promise.all(
      threads.map((t) =>
        gmail.users.threads.get({
          userId: "me",
          id: t.id!,
          format: "metadata",
          metadataHeaders: ["Subject", "From", "To", "Date"],
        })
      )
    );

    const result = threadDetails.map((res) => {
      const thread = res.data;
      const messages = thread.messages ?? [];
      const first = messages[0];
      const last = messages[messages.length - 1];
      const headers = (first?.payload?.headers ?? []) as { name: string; value: string }[];

      function getHeader(name: string) {
        return headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? "";
      }

      const allLabels = messages.flatMap((m) => m.labelIds ?? []);
      const isUnread = allLabels.includes("UNREAD");
      const isStarred = allLabels.includes("STARRED");

      // Format date nicely
      const dateStr = getHeader("Date");
      const date = dateStr ? new Date(dateStr) : new Date();
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffDays = Math.floor(diffMs / 86400000);
      let timeDisplay: string;
      if (diffDays === 0) {
        timeDisplay = date.toLocaleTimeString("en-IE", { hour: "2-digit", minute: "2-digit" });
      } else if (diffDays === 1) {
        timeDisplay = "Yesterday";
      } else if (diffDays < 7) {
        timeDisplay = `${diffDays}d ago`;
      } else {
        timeDisplay = date.toLocaleDateString("en-IE", { day: "numeric", month: "short" });
      }

      return {
        id: thread.id,
        messageCount: messages.length,
        subject: getHeader("Subject") || "(no subject)",
        from: getHeader("From"),
        to: getHeader("To"),
        snippet: last?.snippet ?? "",
        date: timeDisplay,
        rawDate: dateStr,
        unread: isUnread,
        starred: isStarred,
        labelIds: allLabels,
      };
    });

    return NextResponse.json({ threads: result });
  } catch (err: any) {
    if (err.message === "Gmail not connected") {
      return NextResponse.json({ error: "not_connected" }, { status: 401 });
    }
    console.error("Gmail threads error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
