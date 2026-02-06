import { NextRequest, NextResponse } from "next/server";

const TWITCH_CLIENT_ID = process.env.TWITCH_CLIENT_ID;

async function getBroadcasterId(token: string): Promise<string | null> {
  const res = await fetch("https://id.twitch.tv/oauth2/validate", {
    headers: { Authorization: `OAuth ${token}` },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { user_id?: string };
  return data.user_id ?? null;
}

export async function GET(request: NextRequest) {
  const token = request.cookies.get("twitch_access_token")?.value;
  if (!token || !TWITCH_CLIENT_ID) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  const broadcasterId = await getBroadcasterId(token);
  if (!broadcasterId) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }
  let total = 0;
  let cursor: string | undefined;
  do {
    const url = new URL("https://api.twitch.tv/helix/chat/chatters");
    url.searchParams.set("broadcaster_id", broadcasterId);
    url.searchParams.set("moderator_id", broadcasterId);
    url.searchParams.set("first", "1000");
    if (cursor) url.searchParams.set("after", cursor);
    const res = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${token}`,
        "Client-Id": TWITCH_CLIENT_ID,
      },
    });
    if (!res.ok) {
      return NextResponse.json(
        { error: "Failed to get chatters", total: 0 },
        { status: res.status }
      );
    }
    const data = (await res.json()) as {
      data?: unknown[];
      pagination?: { cursor?: string };
    };
    total += data.data?.length ?? 0;
    cursor = data.pagination?.cursor;
  } while (cursor);
  return NextResponse.json({ total });
}
