import { NextResponse } from "next/server";

const TWITCH_CLIENT_ID = process.env.TWITCH_CLIENT_ID;

function getBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  return `https://${raw}`;
}

export async function GET() {
  if (!TWITCH_CLIENT_ID) {
    return NextResponse.json(
      { error: "Twitch OAuth not configured. Set TWITCH_CLIENT_ID." },
      { status: 503 }
    );
  }
  const redirectUri = `${getBaseUrl()}/api/auth/twitch/callback`;
  const scope = encodeURIComponent(
    "user:read:chat moderator:manage:chat_messages moderator:manage:banned_users channel:read:ads channel:edit:commercial channel:manage:ads moderator:read:chatters"
  );
  const url = `https://id.twitch.tv/oauth2/authorize?client_id=${TWITCH_CLIENT_ID}&redirect_uri=${encodeURIComponent(
    redirectUri
  )}&response_type=code&scope=${scope}&force_verify=false`;
  return NextResponse.redirect(url);
}
