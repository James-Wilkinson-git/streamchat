import { NextRequest, NextResponse } from "next/server";
import { applyRefreshedTwitchCookies, getValidTwitchToken } from "@/lib/twitch-auth";

const TWITCH_CLIENT_ID = process.env.TWITCH_CLIENT_ID;

export async function GET(request: NextRequest) {
  const ctx = await getValidTwitchToken(request);
  if (!ctx || !TWITCH_CLIENT_ID) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  const { token, userId: broadcasterId, refreshed } = ctx;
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
      const errorResponse = NextResponse.json(
        { error: "Failed to get chatters", total: 0 },
        { status: res.status }
      );
      applyRefreshedTwitchCookies(errorResponse, refreshed);
      return errorResponse;
    }
    const data = (await res.json()) as {
      data?: unknown[];
      pagination?: { cursor?: string };
    };
    total += data.data?.length ?? 0;
    cursor = data.pagination?.cursor;
  } while (cursor);
  const response = NextResponse.json({ total });
  applyRefreshedTwitchCookies(response, refreshed);
  return response;
}
