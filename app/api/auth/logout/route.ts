import { NextRequest, NextResponse } from "next/server";

function getBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  return `https://${raw}`;
}

function clearCookies(platform: string | null) {
  const baseUrl = getBaseUrl();
  const response = NextResponse.redirect(`${baseUrl}/setup`);
  const opts = {
    path: "/",
    maxAge: 0,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
  };
  if (platform === "youtube" || platform === "all") {
    response.cookies.set("youtube_access_token", "", opts);
    response.cookies.set("youtube_refresh_token", "", opts);
  }
  if (platform === "twitch" || platform === "all") {
    response.cookies.set("twitch_access_token", "", opts);
    response.cookies.set("twitch_refresh_token", "", opts);
  }
  return response;
}

export async function GET(request: NextRequest) {
  const platform = request.nextUrl.searchParams.get("platform");
  return clearCookies(platform);
}

export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const platform = searchParams.get("platform");
  return clearCookies(platform);
}
