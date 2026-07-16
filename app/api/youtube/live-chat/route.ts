import { NextRequest, NextResponse } from "next/server";
import {
  applyRefreshedYouTubeCookie,
  refreshYouTubeAccessToken,
  type RefreshedYouTubeToken,
} from "@/lib/youtube-auth";

export async function GET(request: NextRequest) {
  let token = request.cookies.get("youtube_access_token")?.value;
  if (!token) {
    return NextResponse.json(
      { error: "Not authenticated with YouTube" },
      { status: 401 }
    );
  }
  const liveChatId = request.nextUrl.searchParams.get("liveChatId");
  const pageToken = request.nextUrl.searchParams.get("pageToken") ?? undefined;
  if (!liveChatId) {
    return NextResponse.json({ error: "liveChatId required" }, { status: 400 });
  }
  const params = new URLSearchParams({
    part: "id,snippet,authorDetails",
    liveChatId,
    maxResults: "200",
  });
  if (pageToken) params.set("pageToken", pageToken);
  const url = `https://www.googleapis.com/youtube/v3/liveChat/messages?${params}`;
  let res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  let refreshed: RefreshedYouTubeToken | null = null;
  if (res.status === 401) {
    const refreshToken = request.cookies.get("youtube_refresh_token")?.value;
    refreshed = refreshToken ? await refreshYouTubeAccessToken(refreshToken) : null;
    if (refreshed) {
      token = refreshed.accessToken;
      res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    }
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const errorResponse = NextResponse.json(
      { error: "YouTube API error", details: err },
      { status: res.status }
    );
    applyRefreshedYouTubeCookie(errorResponse, refreshed);
    return errorResponse;
  }
  const data = (await res.json()) as {
    items?: unknown[];
    nextPageToken?: string;
    pollingIntervalMillis?: number;
    offlineAt?: string;
  };
  const response = NextResponse.json({
    items: data.items ?? [],
    nextPageToken: data.nextPageToken,
    pollingIntervalMillis: data.pollingIntervalMillis ?? 5000,
    offlineAt: data.offlineAt,
  });
  applyRefreshedYouTubeCookie(response, refreshed);
  return response;
}
