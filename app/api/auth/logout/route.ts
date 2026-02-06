import { NextRequest, NextResponse } from "next/server";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

function clearCookies(platform: string | null) {
  const response = NextResponse.redirect(BASE_URL);
  const opts = { path: "/", maxAge: 0 };
  if (platform === "youtube" || platform === "all") {
    response.cookies.set("youtube_access_token", "", opts);
    response.cookies.set("youtube_refresh_token", "", opts);
  }
  if (platform === "twitch" || platform === "all") {
    response.cookies.set("twitch_access_token", "", opts);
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
