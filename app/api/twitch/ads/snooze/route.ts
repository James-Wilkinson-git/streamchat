import { NextRequest, NextResponse } from "next/server";
import { applyRefreshedTwitchCookies, getValidTwitchToken } from "@/lib/twitch-auth";

const TWITCH_CLIENT_ID = process.env.TWITCH_CLIENT_ID;

export async function POST(request: NextRequest) {
  const ctx = await getValidTwitchToken(request);
  if (!ctx || !TWITCH_CLIENT_ID) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  const { token, userId: broadcasterId, refreshed } = ctx;
  const res = await fetch(
    `https://api.twitch.tv/helix/channels/ads/schedule/snooze?broadcaster_id=${broadcasterId}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Client-Id": TWITCH_CLIENT_ID,
      },
    }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const errorResponse = NextResponse.json(
      { error: (err as { message?: string }).message || "Snooze failed" },
      { status: res.status }
    );
    applyRefreshedTwitchCookies(errorResponse, refreshed);
    return errorResponse;
  }
  const data = (await res.json()) as {
    data?: Array<{
      snooze_count?: number;
      snooze_refresh_at?: string;
      next_ad_at?: string;
    }>;
  };
  const item = data.data?.[0];
  const response = NextResponse.json({
    snoozeCount: item?.snooze_count ?? 0,
    snoozeRefreshAt: item?.snooze_refresh_at ?? null,
    nextAdAt: item?.next_ad_at ?? null,
  });
  applyRefreshedTwitchCookies(response, refreshed);
  return response;
}
