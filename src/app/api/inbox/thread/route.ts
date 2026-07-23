import { NextRequest, NextResponse } from "next/server";
import { getGmailClient, parseMessage } from "@/lib/gmail";

export async function GET(request: NextRequest) {
  try {
    const threadId = request.nextUrl.searchParams.get("id");
    if (!threadId) return NextResponse.json({ error: "Missing id" }, { status: 400 });

    const { gmail } = await getGmailClient();

    const res = await gmail.users.threads.get({
      userId: "me",
      id: threadId,
      format: "full",
    });

    const messages = (res.data.messages ?? []).map(parseMessage);

    // Mark thread as read
    await gmail.users.threads.modify({
      userId: "me",
      id: threadId,
      requestBody: { removeLabelIds: ["UNREAD"] },
    }).catch(() => {});

    return NextResponse.json({ messages });
  } catch (err: any) {
    console.error("Gmail thread error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
