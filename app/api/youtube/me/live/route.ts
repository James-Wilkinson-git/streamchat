import { NextRequest, NextResponse } from "next/server";
import {
  applyRefreshedYouTubeCookie,
  refreshYouTubeAccessToken,
  type RefreshedYouTubeToken,
} from "@/lib/youtube-auth";

export async function GET(request: NextRequest) {
  let token = request.cookies.get("youtube_access_token")?.value;
  if (!token) {
    return NextResponse.json({ error: "Not authenticated with YouTube" }, { status: 401 });
  }
  let refreshed: RefreshedYouTubeToken | null = null;

  // liveBroadcasts.list with broadcastStatus=active reflects the broadcaster's
  // own stream immediately. search.list?eventType=live is index-backed and can
  // lag several minutes behind a stream actually going live, which made this
  // endpoint report "not live" long after the broadcast started.
  const broadcastsUrl =
    "https://www.googleapis.com/youtube/v3/liveBroadcasts?part=snippet&broadcastStatus=active&broadcastType=all&mine=true";
  let broadcastsRes = await fetch(broadcastsUrl, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (broadcastsRes.status === 401) {
    const refreshToken = request.cookies.get("youtube_refresh_token")?.value;
    refreshed = refreshToken ? await refreshYouTubeAccessToken(refreshToken) : null;
    if (refreshed) {
      token = refreshed.accessToken;
      broadcastsRes = await fetch(broadcastsUrl, {
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  }
  if (!broadcastsRes.ok) {
    const err = await broadcastsRes.json().catch(() => ({}));
    const errorResponse = NextResponse.json(
      { error: "Failed to find live stream", details: err },
      { status: broadcastsRes.status }
    );
    applyRefreshedYouTubeCookie(errorResponse, refreshed);
    return errorResponse;
  }
  const broadcastsData = (await broadcastsRes.json()) as {
    items?: {
      id?: string;
      snippet?: { liveChatId?: string; title?: string };
    }[];
  };
  const broadcast = broadcastsData.items?.[0];
  if (!broadcast) {
    const errorResponse = NextResponse.json(
      { error: "You are not live", live: false },
      { status: 404 }
    );
    applyRefreshedYouTubeCookie(errorResponse, refreshed);
    return errorResponse;
  }
  const videoId = broadcast.id;
  const liveChatId = broadcast.snippet?.liveChatId;
  const title = broadcast.snippet?.title ?? "Live";
  if (!liveChatId) {
    const errorResponse = NextResponse.json(
      { error: "No active chat for this stream", live: true, videoId },
      { status: 404 }
    );
    applyRefreshedYouTubeCookie(errorResponse, refreshed);
    return errorResponse;
  }
  const response = NextResponse.json({ liveChatId, videoId, title });
  applyRefreshedYouTubeCookie(response, refreshed);
  return response;
}
