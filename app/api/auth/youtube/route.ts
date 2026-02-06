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
  // Only request readonly to avoid Google sensitive-scope app verification.
  // Read: channels, search, videos, liveChat messages. Moderation (delete/ban) requires youtube.force-ssl.
  const scope = encodeURIComponent(
    "https://www.googleapis.com/auth/youtube.readonly"
  );
  const url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${YOUTUBE_CLIENT_ID}&redirect_uri=${encodeURIComponent(
    redirectUri
  )}&response_type=code&scope=${scope}&access_type=offline&prompt=consent`;
  return NextResponse.redirect(url);
}
