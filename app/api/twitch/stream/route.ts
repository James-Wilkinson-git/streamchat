import { NextRequest, NextResponse } from "next/server";
import { applyRefreshedTwitchCookies, getValidTwitchToken } from "@/lib/twitch-auth";

const TWITCH_CLIENT_ID = process.env.TWITCH_CLIENT_ID;

export async function GET(request: NextRequest) {
  const ctx = await getValidTwitchToken(request);
  if (!ctx || !TWITCH_CLIENT_ID) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  const { token, userId: broadcasterId, refreshed } = ctx;
  const res = await fetch(
    `https://api.twitch.tv/helix/streams?user_id=${broadcasterId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Client-Id": TWITCH_CLIENT_ID,
      },
    }
  );
  if (!res.ok) {
    const errorResponse = NextResponse.json(
      { error: "Failed to get stream" },
      { status: res.status }
    );
    applyRefreshedTwitchCookies(errorResponse, refreshed);
    return errorResponse;
  }
  const data = (await res.json()) as {
    data?: Array<{ viewer_count?: number; title?: string; game_name?: string }>;
  };
  const stream = data.data?.[0];
  const response = NextResponse.json({
    live: !!stream,
    viewerCount: stream?.viewer_count ?? 0,
    title: stream?.title ?? null,
    gameName: stream?.game_name ?? null,
  });
  applyRefreshedTwitchCookies(response, refreshed);
  return response;
}
