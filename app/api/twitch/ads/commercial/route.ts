import { NextRequest, NextResponse } from "next/server";
import { applyRefreshedTwitchCookies, getValidTwitchToken } from "@/lib/twitch-auth";

const TWITCH_CLIENT_ID = process.env.TWITCH_CLIENT_ID;

export async function POST(request: NextRequest) {
  const ctx = await getValidTwitchToken(request);
  if (!ctx || !TWITCH_CLIENT_ID) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  const { token, userId: broadcasterId, refreshed } = ctx;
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
    const errorResponse = NextResponse.json(
      { error: data.message || data.error || "Failed to start commercial" },
      { status: res.status }
    );
    applyRefreshedTwitchCookies(errorResponse, refreshed);
    return errorResponse;
  }
  const item = data.data?.[0];
  const response = NextResponse.json({
    length: item?.length ?? length,
    message: item?.message ?? "",
    retryAfter: item?.retry_after ?? 480,
  });
  applyRefreshedTwitchCookies(response, refreshed);
  return response;
}
