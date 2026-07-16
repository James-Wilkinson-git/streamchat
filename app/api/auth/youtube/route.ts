import { NextResponse } from "next/server";

const YOUTUBE_CLIENT_ID = process.env.YOUTUBE_CLIENT_ID;

function getBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  return `https://${raw}`;
}

export async function GET() {
  if (!YOUTUBE_CLIENT_ID) {
    return NextResponse.json(
      {
        error:
          "YouTube OAuth not configured. Set YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET.",
      },
      { status: 503 }
    );
  }
  const baseUrl = getBaseUrl();
  const redirectUri = `${baseUrl}/api/auth/youtube/callback`;
  // youtube.force-ssl is required for chat moderation (delete/ban). It's a
  // restricted scope but only needs Google verification if published publicly;
  // for a personal app in testing mode with the account added as a test user
  // it works immediately.
  const scope = encodeURIComponent(
    "https://www.googleapis.com/auth/youtube.force-ssl"
  );
  const url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${YOUTUBE_CLIENT_ID}&redirect_uri=${encodeURIComponent(
    redirectUri
  )}&response_type=code&scope=${scope}&access_type=offline&prompt=consent`;
  return NextResponse.redirect(url);
}
