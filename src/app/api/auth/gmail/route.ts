import { NextRequest, NextResponse } from "next/server";
import { createOAuth2Client } from "@/lib/gmail";
import { isDemoMode } from "@/lib/demo/config";

export async function GET(request: NextRequest) {
  if (isDemoMode()) {
    // No real OAuth in Demo Mode — Gmail inbox sync isn't simulated, so
    // send the user back rather than hitting Google with a fake client id.
    return NextResponse.redirect(new URL("/inbox", request.url));
  }

  const oauth2Client = createOAuth2Client();

  const url = oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: [
      "https://www.googleapis.com/auth/gmail.readonly",
      "https://www.googleapis.com/auth/gmail.send",
      "https://www.googleapis.com/auth/gmail.modify",
      "https://www.googleapis.com/auth/userinfo.email",
    ],
  });

  return NextResponse.redirect(url);
}
