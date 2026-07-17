import { NextRequest, NextResponse } from "next/server";
import {
  applyRefreshedTwitchCookies,
  getValidTwitchToken,
} from "@/lib/twitch-auth";
import {
  applyRefreshedYouTubeCookie,
  refreshYouTubeAccessToken,
} from "@/lib/youtube-auth";

export async function GET(request: NextRequest) {
  let youtube = !!request.cookies.get("youtube_access_token")?.value;
  let youtubeRefreshed = null;
  if (!youtube) {
    const refreshToken = request.cookies.get("youtube_refresh_token")?.value;
    youtubeRefreshed = refreshToken
      ? await refreshYouTubeAccessToken(refreshToken)
      : null;
    youtube = !!youtubeRefreshed;
  }

  // Twitch access tokens are short-lived (~4hrs); validate and transparently
  // refresh here so the connected-status check doesn't go stale mid-session.
  const twitchCtx = await getValidTwitchToken(request);
  const twitch = !!twitchCtx;

  const response = NextResponse.json({ youtube, twitch });
  applyRefreshedYouTubeCookie(response, youtubeRefreshed);
  applyRefreshedTwitchCookies(response, twitchCtx?.refreshed ?? null);
  return response;
}
