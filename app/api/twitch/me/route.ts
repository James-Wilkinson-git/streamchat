import { NextRequest, NextResponse } from "next/server";

const TWITCH_CLIENT_ID = process.env.TWITCH_CLIENT_ID;

export async function GET(request: NextRequest) {
  const token = request.cookies.get("twitch_access_token")?.value;
  if (!token || !TWITCH_CLIENT_ID) {
    return NextResponse.json(
      { error: "Not authenticated with Twitch" },
      { status: 401 }
    );
  }
  const res = await fetch("https://id.twitch.tv/oauth2/validate", {
    headers: { Authorization: `OAuth ${token}` },
  });
  if (!res.ok) {
    return NextResponse.json(
      { error: "Invalid Twitch token" },
      { status: 401 }
    );
  }
  const data = (await res.json()) as {
    user_id?: string;
    login?: string;
    client_id?: string;
  };
  if (!data.user_id || !data.login) {
    return NextResponse.json(
      { error: "Invalid token response" },
      { status: 401 }
    );
  }
  const userRes = await fetch(
    `https://api.twitch.tv/helix/users?id=${data.user_id}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Client-Id": TWITCH_CLIENT_ID,
      },
    }
  );
  if (!userRes.ok) {
    return NextResponse.json(
      { userId: data.user_id, login: data.login, displayName: data.login }
    );
  }
  const userData = (await userRes.json()) as {
    data?: { display_name?: string }[];
  };
  const displayName = userData.data?.[0]?.display_name ?? data.login;
  return NextResponse.json({
    userId: data.user_id,
    login: data.login,
    displayName,
  });
}
