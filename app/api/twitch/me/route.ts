import { NextRequest, NextResponse } from "next/server";
import { applyRefreshedTwitchCookies, getValidTwitchToken } from "@/lib/twitch-auth";

const TWITCH_CLIENT_ID = process.env.TWITCH_CLIENT_ID;

export async function GET(request: NextRequest) {
  const ctx = await getValidTwitchToken(request);
  if (!ctx || !TWITCH_CLIENT_ID) {
    return NextResponse.json(
      { error: "Not authenticated with Twitch" },
      { status: 401 }
    );
  }
  const { token, userId, login, refreshed } = ctx;
  const userRes = await fetch(
    `https://api.twitch.tv/helix/users?id=${userId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Client-Id": TWITCH_CLIENT_ID,
      },
    }
  );
  if (!userRes.ok) {
    const response = NextResponse.json({ userId, login, displayName: login });
    applyRefreshedTwitchCookies(response, refreshed);
    return response;
  }
  const userData = (await userRes.json()) as {
    data?: { display_name?: string }[];
  };
  const displayName = userData.data?.[0]?.display_name ?? login;
  const response = NextResponse.json({ userId, login, displayName });
  applyRefreshedTwitchCookies(response, refreshed);
  return response;
}
