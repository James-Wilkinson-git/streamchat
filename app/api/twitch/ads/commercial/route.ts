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

export async function POST(request: NextRequest) {
  const token = request.cookies.get("twitch_access_token")?.value;
  if (!token || !TWITCH_CLIENT_ID) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  const broadcasterId = await getBroadcasterId(token);
  if (!broadcasterId) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  let length = Number(body?.length);
  if (!Number.isInteger(length) || length < 30) length = 30;
  if (length > 180) length = 180;
  const res = await fetch("https://api.twitch.tv/helix/channels/commercial", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Client-Id": TWITCH_CLIENT_ID,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ broadcaster_id: broadcasterId, length }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    data?: Array<{ length?: number; message?: string; retry_after?: number }>;
    error?: string;
    message?: string;
  };
  if (!res.ok) {
    return NextResponse.json(
      { error: data.message || data.error || "Failed to start commercial" },
      { status: res.status }
    );
  }
  const item = data.data?.[0];
  return NextResponse.json({
    length: item?.length ?? length,
    message: item?.message ?? "",
    retryAfter: item?.retry_after ?? 480,
  });
}
