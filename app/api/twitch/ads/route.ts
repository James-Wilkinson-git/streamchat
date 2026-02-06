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
  const res = await fetch(
    `https://api.twitch.tv/helix/channels/ads?broadcaster_id=${broadcasterId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Client-Id": TWITCH_CLIENT_ID,
      },
    }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    return NextResponse.json(err, { status: res.status });
  }
  const data = (await res.json()) as {
    data?: Array<{
      snooze_count?: number;
      snooze_refresh_at?: string;
      next_ad_at?: string;
      duration?: number;
      last_ad_at?: string;
      preroll_free_time?: number;
    }>;
  };
  const item = data.data?.[0];
  return NextResponse.json({
    snoozeCount: item?.snooze_count ?? 0,
    snoozeRefreshAt: item?.snooze_refresh_at ?? null,
    nextAdAt: item?.next_ad_at ?? null,
    duration: item?.duration ?? null,
    lastAdAt: item?.last_ad_at ?? null,
    prerollFreeTime: item?.preroll_free_time ?? 0,
  });
}
