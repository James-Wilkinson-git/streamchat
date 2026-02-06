import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const youtube = !!request.cookies.get("youtube_access_token")?.value;
  const twitch = !!request.cookies.get("twitch_access_token")?.value;
  return NextResponse.json({ youtube, twitch });
}
