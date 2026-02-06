import { NextRequest, NextResponse } from "next/server";
import { ensureTwitchChannel } from "@/lib/twitch-connection";
import { getTwitchMessages } from "@/lib/twitch-chat";

export async function GET(request: NextRequest) {
  const channel = request.nextUrl.searchParams.get("channel");
  if (!channel?.trim()) {
    return NextResponse.json({ error: "channel required" }, { status: 400 });
  }
  ensureTwitchChannel(channel);
  const messages = getTwitchMessages(channel);
  return NextResponse.json({ items: messages });
}
