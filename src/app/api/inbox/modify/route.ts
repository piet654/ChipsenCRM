import { NextRequest, NextResponse } from "next/server";
import { getGmailClient } from "@/lib/gmail";

export async function POST(request: NextRequest) {
  try {
    const { threadId, action } = await request.json();
    const { gmail } = await getGmailClient();

    const modifyMap: Record<string, { addLabelIds?: string[]; removeLabelIds?: string[] }> = {
      star:     { addLabelIds: ["STARRED"] },
      unstar:   { removeLabelIds: ["STARRED"] },
      read:     { removeLabelIds: ["UNREAD"] },
      unread:   { addLabelIds: ["UNREAD"] },
      archive:  { removeLabelIds: ["INBOX"] },
      trash:    { addLabelIds: ["TRASH"], removeLabelIds: ["INBOX"] },
    };

    const body = modifyMap[action];
    if (!body) return NextResponse.json({ error: "Unknown action" }, { status: 400 });

    await gmail.users.threads.modify({ userId: "me", id: threadId, requestBody: body });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
